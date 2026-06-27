import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { ListingDetail } from './pages/ListingDetail';
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="listings" element={<Navigate to="/" replace />} />
          <Route path="listings/:id" element={<ListingDetail />} />
          <Route
            path="settings"
            element={
            <div className="p-8 text-slate-500">
                Settings Page (Coming Soon)
              </div>
            } />
          
        </Route>
      </Routes>
    </BrowserRouter>);

}
