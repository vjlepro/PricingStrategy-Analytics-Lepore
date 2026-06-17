import pandas as pd
import numpy as np
import json
from scipy.optimize import minimize_scalar
import warnings
warnings.filterwarnings('ignore')

np.random.seed(99)

# ── 1. Define 20 retail SKUs ─────────────────────────────────────────────────
# NOTE ON SCALE: These SKUs represent a product sub-portfolio.
# Monthly SKU revenue (~$8K–$25K per SKU, ~$180K total) is intentionally
# smaller than the channel forecast ($500K–$700K/month), which models
# company-wide revenue across all product lines and channels.
# These two models are INDEPENDENT — SKU pricing ≠ channel revenue.

skus = [
    {"id": "SKU001", "name": "Wireless Earbuds Pro",     "category": "Electronics", "base_price": 79.99,  "base_units": 180, "cogs": 28.00, "true_elasticity": -1.8},
    {"id": "SKU002", "name": "USB-C Hub 7-Port",         "category": "Electronics", "base_price": 45.99,  "base_units": 220, "cogs": 14.00, "true_elasticity": -2.1},
    {"id": "SKU003", "name": "Laptop Stand Aluminum",    "category": "Electronics", "base_price": 39.99,  "base_units": 195, "cogs": 12.00, "true_elasticity": -1.5},
    {"id": "SKU004", "name": "Mechanical Keyboard TKL",  "category": "Electronics", "base_price": 129.99, "base_units": 95,  "cogs": 52.00, "true_elasticity": -1.3},
    {"id": "SKU005", "name": "Webcam 1080p HD",          "category": "Electronics", "base_price": 59.99,  "base_units": 165, "cogs": 18.00, "true_elasticity": -2.4},
    {"id": "SKU006", "name": "Running Shoes M",          "category": "Apparel",     "base_price": 89.99,  "base_units": 130, "cogs": 31.00, "true_elasticity": -2.8},
    {"id": "SKU007", "name": "Yoga Pants W",             "category": "Apparel",     "base_price": 54.99,  "base_units": 210, "cogs": 16.00, "true_elasticity": -3.1},
    {"id": "SKU008", "name": "Puffer Jacket M",          "category": "Apparel",     "base_price": 149.99, "base_units": 75,  "cogs": 58.00, "true_elasticity": -1.9},
    {"id": "SKU009", "name": "Cotton Crew Tee 3-Pack",   "category": "Apparel",     "base_price": 34.99,  "base_units": 280, "cogs": 9.00,  "true_elasticity": -3.5},
    {"id": "SKU010", "name": "Denim Jeans Slim",         "category": "Apparel",     "base_price": 69.99,  "base_units": 155, "cogs": 24.00, "true_elasticity": -2.6},
    {"id": "SKU011", "name": "Protein Powder 5lb",       "category": "Health",      "base_price": 49.99,  "base_units": 240, "cogs": 17.00, "true_elasticity": -1.2},
    {"id": "SKU012", "name": "Vitamin D3 Gummies",       "category": "Health",      "base_price": 19.99,  "base_units": 310, "cogs": 5.00,  "true_elasticity": -0.9},
    {"id": "SKU013", "name": "Resistance Bands Set",     "category": "Health",      "base_price": 24.99,  "base_units": 260, "cogs": 6.00,  "true_elasticity": -2.2},
    {"id": "SKU014", "name": "Foam Roller 36in",         "category": "Health",      "base_price": 29.99,  "base_units": 190, "cogs": 8.00,  "true_elasticity": -1.7},
    {"id": "SKU015", "name": "Shaker Bottle 28oz",       "category": "Health",      "base_price": 14.99,  "base_units": 340, "cogs": 3.50,  "true_elasticity": -2.9},
    {"id": "SKU016", "name": "Stainless Water Bottle",   "category": "Home",        "base_price": 34.99,  "base_units": 200, "cogs": 9.00,  "true_elasticity": -2.0},
    {"id": "SKU017", "name": "Air Purifier Compact",     "category": "Home",        "base_price": 89.99,  "base_units": 110, "cogs": 34.00, "true_elasticity": -1.4},
    {"id": "SKU018", "name": "Bamboo Cutting Board Set", "category": "Home",        "base_price": 39.99,  "base_units": 175, "cogs": 11.00, "true_elasticity": -1.6},
    {"id": "SKU019", "name": "Scented Candle 3-Pack",    "category": "Home",        "base_price": 27.99,  "base_units": 230, "cogs": 7.00,  "true_elasticity": -3.3},
    {"id": "SKU020", "name": "Throw Blanket Sherpa",     "category": "Home",        "base_price": 44.99,  "base_units": 185, "cogs": 14.00, "true_elasticity": -2.0},
]
sku_df = pd.DataFrame(skus)

# ── 2. Generate 36 months of price + volume history ──────────────────────────
months = pd.date_range(start='2021-01-01', periods=36, freq='MS')
all_rows = []

for _, sku in sku_df.iterrows():
    base_price = sku['base_price']
    base_units = sku['base_units']
    elasticity = sku['true_elasticity']

    for i, month in enumerate(months):
        # Realistic price changes over 3 years
        trend_factor = 1 + (i / 36) * 0.08
        promo = np.random.choice([1.0, 1.0, 1.0, 0.85, 0.90], p=[0.6, 0.15, 0.1, 0.1, 0.05])
        noise = np.random.normal(1.0, 0.015)
        price = round(base_price * trend_factor * promo * noise, 2)
        price = max(price, sku['cogs'] * 1.15)  # never below 115% of COGS

        log_price_ratio = np.log(price / base_price)
        log_units = np.log(base_units) + elasticity * log_price_ratio + np.random.normal(0, 0.10)
        units = max(1, int(np.exp(log_units)))
        revenue = round(price * units, 2)
        cogs_total = round(sku['cogs'] * units, 2)
        profit = round(revenue - cogs_total, 2)

        all_rows.append({
            'sku_id': sku['id'],
            'sku_name': sku['name'],
            'category': sku['category'],
            'month': str(month)[:7],
            'price': price,
            'units_sold': units,
            'revenue': revenue,
            'cogs': cogs_total,
            'profit': profit,
        })

hist_df = pd.DataFrame(all_rows)
print(f"Pricing history: {hist_df.shape}")
print(f"Avg monthly revenue per SKU: ${hist_df.groupby('sku_id')['revenue'].mean().mean():,.0f}")
print(f"Total portfolio monthly revenue: ${hist_df.groupby('month')['revenue'].sum().mean():,.0f}")

# ── 3. Fit price elasticity per SKU (log-log OLS) ────────────────────────────
from sklearn.linear_model import LinearRegression

elasticity_results = []

for _, sku_meta in sku_df.iterrows():
    sku_id = sku_meta['id']
    df_sku = hist_df[hist_df['sku_id'] == sku_id].copy()

    X = np.log(df_sku['price'].values).reshape(-1, 1)
    y = np.log(df_sku['units_sold'].values)
    model = LinearRegression().fit(X, y)
    elasticity = model.coef_[0]
    r2 = model.score(X, y)

    avg_price  = df_sku['price'].mean()
    avg_units  = df_sku['units_sold'].mean()
    avg_rev    = df_sku['revenue'].mean()
    avg_profit = df_sku['profit'].mean()
    cogs_unit  = sku_meta['cogs']

    # Revenue-maximizing price: dR/dP = 0 → P* = P_ref * (e/(e+1)) relative solution
    # Numerically minimize -revenue over a realistic price range
    def neg_revenue(p):
        u = avg_units * (p / avg_price) ** elasticity
        return -(p * max(0, u))

    def neg_profit(p):
        u = avg_units * (p / avg_price) ** elasticity
        return -((p - cogs_unit) * max(0, u))

    price_min = max(cogs_unit * 2.0, avg_price * 0.70)  # floor: 2x COGS or 70% of current
    price_max = avg_price * 1.50  # ceiling: 50% above current (realistic retail range)

    rev_result  = minimize_scalar(neg_revenue,  bounds=(price_min, price_max), method='bounded')
    prof_result = minimize_scalar(neg_profit,   bounds=(price_min, price_max), method='bounded')

    rev_opt_price    = round(rev_result.x, 2)
    profit_opt_price = round(prof_result.x, 2)

    rev_opt_units    = max(1, int(avg_units * (rev_opt_price    / avg_price) ** elasticity))
    profit_opt_units = max(1, int(avg_units * (profit_opt_price / avg_price) ** elasticity))

    rev_opt_revenue       = round(rev_opt_price    * rev_opt_units, 2)
    rev_opt_profit        = round((rev_opt_price    - cogs_unit) * rev_opt_units, 2)
    profit_opt_revenue    = round(profit_opt_price  * profit_opt_units, 2)
    profit_opt_profit_val = round((profit_opt_price - cogs_unit) * profit_opt_units, 2)

    rev_lift_pct    = round((rev_opt_revenue / avg_rev - 1) * 100, 1)
    profit_lift_pct = round((profit_opt_profit_val / avg_profit - 1) * 100, 1)

    if elasticity > -1:
        classification = "Inelastic"
        note = "Raise price — demand holds, revenue rises"
    elif elasticity < -2.5:
        classification = "Highly Elastic"
        note = "Lower price to drive volume & revenue"
    else:
        classification = "Elastic"
        note = "Moderate sensitivity — optimize carefully"

    elasticity_results.append({
        'sku_id':                  sku_id,
        'sku_name':                sku_meta['name'],
        'category':                sku_meta['category'],
        'current_avg_price':       round(avg_price, 2),
        'cogs_per_unit':           cogs_unit,
        'avg_monthly_units':       round(avg_units, 1),
        'avg_monthly_revenue':     round(avg_rev, 2),
        'avg_monthly_profit':      round(avg_profit, 2),
        'elasticity':              round(elasticity, 3),
        'r2':                      round(r2, 3),
        'classification':          classification,
        'classification_note':     note,
        'rev_optimal_price':       rev_opt_price,
        'profit_optimal_price':    profit_opt_price,
        'rev_opt_monthly_revenue': rev_opt_revenue,
        'rev_opt_monthly_profit':  rev_opt_profit,
        'profit_opt_monthly_revenue': profit_opt_revenue,
        'profit_opt_monthly_profit':  profit_opt_profit_val,
        'revenue_lift_pct':        rev_lift_pct,
        'profit_lift_pct':         profit_lift_pct,
    })

elast_df = pd.DataFrame(elasticity_results)
print("\nElasticity & Optimizer Results:")
print(elast_df[['sku_name','elasticity','classification','current_avg_price','rev_optimal_price','revenue_lift_pct']].to_string())

# ── 4. Portfolio tradeoff curve ───────────────────────────────────────────────
tradeoff = []
for mult in np.linspace(0.6, 1.8, 40):
    total_rev = 0
    total_profit = 0
    for _, row in elast_df.iterrows():
        p = row['current_avg_price'] * mult
        p = max(p, row['cogs_per_unit'] * 1.05)
        u = max(0, row['avg_monthly_units'] * (p / row['current_avg_price']) ** row['elasticity'])
        total_rev    += p * u
        total_profit += (p - row['cogs_per_unit']) * u
    tradeoff.append({
        'price_multiplier': round(mult, 3),
        'price_index':      round(mult * 100, 1),
        'total_revenue':    round(total_rev, 2),
        'total_profit':     round(total_profit, 2),
    })

tradeoff_df = pd.DataFrame(tradeoff)
max_rev_row    = tradeoff_df.loc[tradeoff_df['total_revenue'].idxmax()]
max_profit_row = tradeoff_df.loc[tradeoff_df['total_profit'].idxmax()]
print(f"\nMax Revenue  @ price index {max_rev_row['price_index']:.0f}: ${max_rev_row['total_revenue']:,.0f}/mo")
print(f"Max Profit   @ price index {max_profit_row['price_index']:.0f}: ${max_profit_row['total_profit']:,.0f}/mo")

# ── 5. Category monthly revenue ───────────────────────────────────────────────
cat_monthly = hist_df.groupby(['month','category'])[['revenue','profit']].sum().reset_index()
cat_data = {}
for cat in hist_df['category'].unique():
    cat_data[cat] = [
        {'month': r['month'], 'revenue': round(r['revenue'],2), 'profit': round(r['profit'],2)}
        for _, r in cat_monthly[cat_monthly['category']==cat].iterrows()
    ]

# ── 6. Price-volume scatter (all SKUs, sampled) ───────────────────────────────
scatter = []
for _, row in hist_df.sample(400, random_state=42).iterrows():
    scatter.append({
        'sku': row['sku_name'][:20],
        'category': row['category'],
        'price': row['price'],
        'units': row['units_sold'],
        'revenue': row['revenue'],
        'month': row['month'],
    })

# ── 7. Summary + context note ─────────────────────────────────────────────────
total_current_rev    = elast_df['avg_monthly_revenue'].sum()
total_rev_opt        = elast_df['rev_opt_monthly_revenue'].sum()
total_current_profit = elast_df['avg_monthly_profit'].sum()
total_profit_opt     = elast_df['profit_opt_monthly_profit'].sum()

summary = {
    'total_skus': 20,
    'categories': list(hist_df['category'].unique()),
    'inelastic_count':      int((elast_df['classification']=='Inelastic').sum()),
    'elastic_count':        int((elast_df['classification']=='Elastic').sum()),
    'highly_elastic_count': int((elast_df['classification']=='Highly Elastic').sum()),
    'avg_elasticity':       round(elast_df['elasticity'].mean(), 3),
    'total_current_monthly_revenue':    round(total_current_rev, 2),
    'total_rev_optimized_revenue':      round(total_rev_opt, 2),
    'total_current_monthly_profit':     round(total_current_profit, 2),
    'total_profit_optimized_profit':    round(total_profit_opt, 2),
    'portfolio_rev_lift_pct':           round((total_rev_opt / total_current_rev - 1)*100, 1),
    'portfolio_profit_lift_pct':        round((total_profit_opt / total_current_profit - 1)*100, 1),
    'max_rev_price_index':    float(max_rev_row['price_index']),
    'max_profit_price_index': float(max_profit_row['price_index']),
    # Context note shown on dashboard
    'scope_note': (
        "This pricing model covers 20 retail SKUs representing one product sub-portfolio. "
        "Monthly SKU revenue (~$" + f"{total_current_rev:,.0f}" + ") is a subset of total company revenue "
        "and does NOT directly map to the channel forecast model ($500K–$700K/month), "
        "which reflects company-wide sales across all product lines, channels, and markets. "
        "The two models are complementary but independent analytical views."
    )
}

pricing_data = {
    'elasticity':       elast_df.to_dict('records'),
    'tradeoff_curve':   tradeoff,
    'category_monthly': cat_data,
    'price_scatter':    scatter,
    'summary':          summary,
}

import os
os.makedirs('/home/user/workspace/sales-dashboard/client/src/data', exist_ok=True)
with open('/home/user/workspace/sales-dashboard/client/src/data/pricing_data.json', 'w') as f:
    json.dump(pricing_data, f, indent=2)

print("\n✅ pricing_data.json written")
print(f"   Current Portfolio Rev:    ${total_current_rev:,.0f}/mo")
print(f"   Rev-Optimized Rev:        ${total_rev_opt:,.0f}/mo  ({summary['portfolio_rev_lift_pct']:+.1f}%)")
print(f"   Current Portfolio Profit: ${total_current_profit:,.0f}/mo")
print(f"   Profit-Optimized Profit:  ${total_profit_opt:,.0f}/mo  ({summary['portfolio_profit_lift_pct']:+.1f}%)")
print(f"\n   Scope note baked in: YES")
