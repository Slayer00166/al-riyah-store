import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext.jsx';
import Home from './pages/Home.jsx';
import Admin from './pages/Admin.jsx';
import Toast from './components/Toast.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toast />
      </StoreProvider>
    </BrowserRouter>
  );
}
