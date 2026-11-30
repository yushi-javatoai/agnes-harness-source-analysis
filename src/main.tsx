import React from 'react';
import ReactDOM from 'react-dom/client';
import 'antd/dist/reset.css';
import '@xyflow/react/dist/style.css';
import './styles/tokens.css';
import './styles/global.css';
import './styles/layout.css';
import './styles/pages.css';
import './styles/graph.css';
import './styles/refine.css';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
