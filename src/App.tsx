import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CommandPage } from './pages/CommandPage';
import { FeaturesPage } from './pages/FeaturesPage';
export function App() {
  return (
    <BrowserRouter>
      <div className="w-full min-h-screen bg-bg-primary grid-bg">
        <Routes>
          <Route path="/" element={<CommandPage />} />
          <Route path="/features" element={<FeaturesPage />} />
        </Routes>
      </div>
    </BrowserRouter>);

}