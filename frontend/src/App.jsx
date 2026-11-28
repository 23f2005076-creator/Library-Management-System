import AppRoutes from "./routes/AppRoutes";
import MaintenanceBanner from "./components/common/MaintenanceBanner";

function App() {
  return (
    <>
      <MaintenanceBanner />
      <AppRoutes />
    </>
  );
}

export default App;