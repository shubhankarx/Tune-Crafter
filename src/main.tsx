import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import Studio from './Studio.tsx'
import './studio.css'
import './scss/style.scss'
import ReactGA from 'react-ga4';

const TRACKING_ID = "G-J108BT7PYF"; // OUR_TRACKING_ID
ReactGA.initialize(TRACKING_ID);


const original = new URLSearchParams(window.location.search).get('view') === 'original';
document.documentElement.classList.add(original ? 'original-page' : 'studio-page');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {original ? <><App /><a className="studio-return" href="./">Back to studio</a></> : <Studio />}
  </React.StrictMode>,
)
