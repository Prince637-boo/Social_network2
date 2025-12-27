import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Home from '../../pages/Home.js';
import Profil from '../../pages/Profil.js';
import Trending from '../../pages/Trending.js';
import Navbar from '../Navbar.js';

const AppRoutes = () => {
  return (
    <div>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/profil" element={<Profil />} />
        <Route path="/trending" element={<Trending />} />
      </Routes>
    </div>
  );
};

export default AppRoutes;