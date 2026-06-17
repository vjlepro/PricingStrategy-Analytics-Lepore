import pandas as pd
import numpy as np
import json
import warnings
warnings.filterwarnings('ignore')

from mlforecast import MLForecast
from mlforecast.lag_transforms import RollingMean
from lightgbm import LGBMRegressor
from sklearn.linear_model import LinearRegression

np.random.seed(42)

# ── 1. Generate historical data (matches notebook exactly) ──────────────────
dates = pd.date_range(start='2021-01-01', periods=36, freq='MS')

channels = {
    'Direct':  500 + np.arange(36) * 8  + np.random.normal(0, 30, 36),
    'Retail':  300 + np.arange(36) * 5  + np.random.normal(0, 20, 36),
    'Online':  150 + np.arange(36) * 12 + np.random.normal(0, 25, 36),
}

dfs = []
for channel, values in channels.items():
    df_ch = pd.DataFrame({
        'unique_id': channel,
        'ds': dates,
        'y': values.round(2)
    })
    dfs.append(df_ch)

df = pd.concat(dfs, ignore_index=True)
print(f'Historical data: {df.shape}')

# ── 2. Build model (matches notebook) ───────────────────────────────────────
fcst = MLForecast(
    models={
        'LightGBM': LGBMRegressor(n_estimators=100, learning_rate=0.1, random_state=42, verbose=-1),
        'LinearRegression': LinearRegression()
    },
    freq='MS',
    lags=[1, 3, 6],
    lag_transforms={
        1: [RollingMean(window_size=3)],
        3: [RollingMean(window_size=6)],
    },
    date_features=['month']
)

fcst.fit(df)
print('Model trained.')

# ── 3. Generate 6-month forecast ────────────────────────────────────────────
horizon = 6
forecast_df = fcst.predict(horizon)
print('Forecast generated.')
print(forecast_df.head(10))

# ── 4. Cross-validation ─────────────────────────────────────────────────────
cv_df = fcst.cross_validation(df=df, n_windows=3, h=6)

def mae(actual, predicted):
    return np.mean(np.abs(actual - predicted))

def rmse(actual, predicted):
    return np.sqrt(np.mean((actual - predicted) ** 2))

results = []
for channel in df['unique_id'].unique():
    cv_ch = cv_df[cv_df['unique_id'] == channel]
    for model in ['LightGBM', 'LinearRegression']:
        results.append({
            'Channel': channel,
            'Model': model,
            'MAE': round(mae(cv_ch['y'], cv_ch[model]), 2),
            'RMSE': round(rmse(cv_ch['y'], cv_ch[model]), 2),
            'MAPE': round(np.mean(np.abs((cv_ch['y'] - cv_ch[model]) / cv_ch['y'])) * 100, 2)
        })

results_df = pd.DataFrame(results)
print('\nCV Results:')
print(results_df)

# ── 5. Feature importance ────────────────────────────────────────────────────
preprocessed = fcst.preprocess(df)
feature_cols = [c for c in preprocessed.columns if c not in ['unique_id', 'ds', 'y']]
X = preprocessed[feature_cols].dropna()
y_feat = preprocessed.loc[X.index, 'y']

lgbm_standalone = LGBMRegressor(n_estimators=100, learning_rate=0.1, random_state=42, verbose=-1)
lgbm_standalone.fit(X, y_feat)

feature_importance = pd.DataFrame({
    'Feature': feature_cols,
    'Importance': lgbm_standalone.feature_importances_
}).sort_values('Importance', ascending=False)
print('\nFeature Importance:')
print(feature_importance)

# ── 6. Build confidence bands (±1 std of cv residuals per channel) ──────────
conf_bands = {}
for channel in df['unique_id'].unique():
    cv_ch = cv_df[cv_df['unique_id'] == channel]
    residuals = cv_ch['y'] - cv_ch['LightGBM']
    conf_bands[channel] = round(residuals.std(), 2)

# ── 7. Export JSON data files ────────────────────────────────────────────────
import os
os.makedirs('/home/user/workspace/sales-dashboard/client/src/data', exist_ok=True)

# Historical data
hist_data = {}
for channel in df['unique_id'].unique():
    ch_df = df[df['unique_id'] == channel].copy()
    hist_data[channel] = [
        {'month': str(r['ds'])[:7], 'sales': round(r['y'], 2)}
        for _, r in ch_df.iterrows()
    ]

# Forecast data with confidence bands
fcast_data = {}
for channel in forecast_df['unique_id'].unique():
    ch_fcast = forecast_df[forecast_df['unique_id'] == channel].copy()
    band = conf_bands.get(channel, 30)
    fcast_data[channel] = [
        {
            'month': str(r['ds'])[:7],
            'LightGBM': round(r['LightGBM'], 2),
            'LinearRegression': round(r['LinearRegression'], 2),
            'upper': round(r['LightGBM'] + band, 2),
            'lower': round(r['LightGBM'] - band, 2)
        }
        for _, r in ch_fcast.iterrows()
    ]

# Summary KPIs
kpis = {}
for channel in df['unique_id'].unique():
    hist = df[df['unique_id'] == channel]['y']
    fcast = forecast_df[forecast_df['unique_id'] == channel]['LightGBM']
    last_actual = hist.iloc[-1]
    last_fcast = fcast.iloc[-1]
    avg_monthly_growth = ((hist.iloc[-1] / hist.iloc[0]) ** (1/35) - 1) * 100
    kpis[channel] = {
        'last_actual': round(last_actual, 2),
        'forecast_end': round(last_fcast, 2),
        'growth_rate': round(avg_monthly_growth, 2),
        'total_36mo': round(hist.sum(), 2),
        'forecast_6mo_total': round(fcast.sum(), 2),
        'conf_band': conf_bands.get(channel, 30)
    }

# CV accuracy results
cv_results = results_df.to_dict('records')

# Feature importance
feat_imp = feature_importance.to_dict('records')

# Combined JSON
dashboard_data = {
    'historical': hist_data,
    'forecast': fcast_data,
    'kpis': kpis,
    'cv_results': cv_results,
    'feature_importance': feat_imp,
    'metadata': {
        'channels': list(df['unique_id'].unique()),
        'hist_start': '2021-01',
        'hist_end': '2023-12',
        'forecast_start': '2024-01',
        'forecast_end': '2024-06',
        'horizon': 6,
        'models': ['LightGBM', 'LinearRegression']
    }
}

with open('/home/user/workspace/sales-dashboard/client/src/data/forecast_data.json', 'w') as f:
    json.dump(dashboard_data, f, indent=2)

print('\n✅ forecast_data.json written successfully')
print(f'   Channels: {list(kpis.keys())}')
print(f'   KPIs: {json.dumps(kpis, indent=2)}')
print(f'   CV Results saved: {len(cv_results)} rows')
print(f'   Feature importance saved: {len(feat_imp)} features')
