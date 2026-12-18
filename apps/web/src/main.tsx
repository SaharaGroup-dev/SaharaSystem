import { createRoot } from 'react-dom/client';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemen root aplikasi tidak ditemukan.');

createRoot(root).render(null);
