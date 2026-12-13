import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/index.css';
import './styles/Christmas.css';
import App from './App';
import { applySeasonTheme } from './theme/season';
import reportWebVitals from './reportWebVitals';

// ธีมตามเทศกาล (ธันวาคม = คริสต์มาส) ใส่ก่อนวาดหน้าแรก
applySeasonTheme();

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
