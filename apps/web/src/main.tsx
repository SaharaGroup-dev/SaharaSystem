import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { StatusPage } from './status-page';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemen root aplikasi tidak ditemukan.');

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StatusPage />} />
        <Route path="/status" element={<StatusPage />} />
        <Route path="*" element={
          <main className="mx-auto max-w-xl px-5 pt-20">
            <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
            <Link className="mt-4 inline-block underline" to="/">Kembali ke status koneksi</Link>
          </main>
        } />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
