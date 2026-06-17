import { Switch, Route, Router } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { Sidebar } from "./components/Sidebar";
import Overview from "./pages/Overview";
import Forecast from "./pages/Forecast";
import Accuracy from "./pages/Accuracy";
import FeatureImportance from "./pages/FeatureImportance";
import PriceElasticity from "./pages/PriceElasticity";
import PricingOptimizer from "./pages/PricingOptimizer";
import Methodology from "./pages/Methodology";

export default function App() {
  return (
    <Router hook={useHashLocation}>
      <div className="flex min-h-screen bg-[#0d1117] text-white">
        <Sidebar />
        <main className="flex-1 ml-64 p-8 overflow-auto">
          <Switch>
            <Route path="/" component={Overview} />
            <Route path="/forecast" component={Forecast} />
            <Route path="/accuracy" component={Accuracy} />
            <Route path="/features" component={FeatureImportance} />
            <Route path="/elasticity" component={PriceElasticity} />
            <Route path="/optimizer" component={PricingOptimizer} />
            <Route path="/methodology" component={Methodology} />
          </Switch>
        </main>
      </div>
    </Router>
  );
}
