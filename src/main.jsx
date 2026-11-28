import React, { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Search, Bell, ChevronDown, Star, ArrowUpRight, ArrowDownLeft,
  Plus, Globe2, Menu, X, Settings, Check, Wallet, TrendingUp,
  ExternalLink, ShieldCheck, HelpCircle
} from 'lucide-react'
import './styles.css'

const markets = [
  { symbol:'BTC', name:'Bitcoin', price:'67,842.10', change:'+2.84%', color:'#f7931a', mark:'₿' },
  { symbol:'ETH', name:'Ethereum', price:'3,478.26', change:'+1.62%', color:'#627eea', mark:'◆' },
  { symbol:'SOL', name:'Solana', price:'148.91', change:'+4.21%', color:'#14f195', mark:'S' },
  { symbol:'DOGE', name:'Dogecoin', price:'0.1428', change:'−0.38%', color:'#c2a633', mark:'Ð' },
  { symbol:'USDC', name:'USD Coin', price:'1.0000', change:'0.00%', color:'#2775ca', mark:'$' },
]

const coins = [
  ['BTC','Bitcoin','67,842.10','+2.84%','#f7931a','₿'], ['ETH','Ethereum','3,478.26','+1.62%','#627eea','◆'],
  ['SOL','Solana','148.91','+4.21%','#14f195','S'], ['XRP','XRP','0.5241','−1.12%','#23292f','✕'],
  ['DOGE','Dogecoin','0.1428','−0.38%','#c2a633','Ð'], ['USDC','USD Coin','1.0000','0.00%','#2775ca','$'],
]

function Logo() {
  return <a className="logo" href="#" aria-label="Gemini home"><span className="logo-mark"><i /><i /></span><span>gemini</span></a>
}

function Coin({ item, small=false }) {
  return <div className="coin" style={{ '--coin': item[4] || item.color }}>{small ? item.mark : item[5]}</div>
}

function Header({ onMenu }) {
  return <header>
    <div className="header-left">
      <button className="mobile-menu" onClick={onMenu} aria-label="Open menu"><Menu size={21}/></button>
      <Logo />
      <nav>
        <a className="active" href="#">Markets</a><a href="#">Exchange</a><a href="#">Earn</a>
        <a href="#">Gemini Credit Card</a><a href="#">Derivatives</a>
      </nav>
    </div>
    <div className="header-actions">
      <button className="icon-btn"><Search size={19}/></button>
      <button className="icon-btn notify"><Bell size={19}/></button>
      <button className="sign-in">Sign in</button>
      <button className="create">Create account</button>
    </div>
  </header>
}

function Sidebar({ open, close }) {
  return <>
    {open && <div className="overlay" onClick={close}/>} 
    <aside className={open ? 'open' : ''}>
      <div className="mobile-aside-head"><Logo/><button onClick={close}><X/></button></div>
      <button className="search-box"><Search size={16}/><span>Search assets</span><kbd>/</kbd></button>
      <div className="side-section"><p>Popular</p>{coins.slice(0,5).map((c,i)=><SideRow key={c[0]} c={c} first={i===0}/>)}</div>
      <div className="side-section"><p>New listings</p>{coins.slice(4).map(c=><SideRow key={c[0]} c={c}/>)}</div>
    </aside>
  </>
}

function SideRow({c,first}) {
  return <button className="side-row"><Star size={14} className={first?'star active':'star'}/><div className="mini-coin" style={{background:c[4]}}>{c[5]}</div><div><strong>{c[0]}</strong><small>{c[1]}</small></div></button>
}

function Chart() {
  const bars=[28,34,31,36,33,40,43,38,45,42,48,52,49,58,55,62,59,67,64,72,68,76,73,82,78,86,83,89,94,91]
  return <div className="chart-wrap">
    <div className="chart-y"><span>68,000</span><span>67,500</span><span>67,000</span><span>66,500</span><span>66,000</span></div>
    <svg viewBox="0 0 900 250" preserveAspectRatio="none" className="chart" aria-label="Bitcoin price chart">
      <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#00dc93" stopOpacity=".28"/><stop offset="1" stopColor="#00dc93" stopOpacity="0"/></linearGradient></defs>
      {[25,75,125,175,225].map(y=><line key={y} x1="0" x2="900" y1={y} y2={y} stroke="#edf0f2"/>)}
      <path d="M0 190 C35 194 48 174 78 182 S120 164 145 170 S190 154 220 163 S270 144 300 149 S340 130 370 138 S420 116 445 128 S480 112 510 119 S555 92 580 105 S615 84 645 91 S690 68 720 74 S765 55 795 62 S835 38 900 45 L900 250 L0 250 Z" fill="url(#fill)"/>
      <path d="M0 190 C35 194 48 174 78 182 S120 164 145 170 S190 154 220 163 S270 144 300 149 S340 130 370 138 S420 116 445 128 S480 112 510 119 S555 92 580 105 S615 84 645 91 S690 68 720 74 S765 55 795 62 S835 38 900 45" fill="none" stroke="#00b57a" strokeWidth="3"/>
    </svg>
    <div className="chart-x"><span>06:00</span><span>09:00</span><span>12:00</span><span>15:00</span><span>18:00</span><span>21:00</span></div>
  </div>
}

function TradePanel() {
  const [side,setSide]=useState('buy')
  const [type,setType]=useState('Market')
  return <div className="trade-panel">
    <div className="tabs"><button className={side==='buy'?'selected buy':'buy'} onClick={()=>setSide('buy')}>Buy</button><button className={side==='sell'?'selected sell':'sell'} onClick={()=>setSide('sell')}>Sell</button></div>
    <div className="trade-options"><button className="active">Market</button><button>Limit</button><button>Recurring</button></div>
    <label>Spend</label>
    <div className="amount"><input value="1,000.00" readOnly/><button><span className="usd">$</span> USD <ChevronDown size={14}/></button></div>
    <label>Receive <span>Estimated</span></label>
    <div className="amount"><input value="0.014738" readOnly/><button><Coin item={{...markets[0],color:'#f7931a',mark:'₿'}}/> BTC <ChevronDown size={14}/></button></div>
    <div className="quote"><span>Estimated price</span><strong>$67,842.10</strong></div>
    <button className="trade-btn" onClick={()=>alert('Sign in to begin trading')}>Sign in to {side}</button>
  </div>
}

function App() {
  const [menu,setMenu]=useState(false)
  const [period,setPeriod]=useState('1D')
  return <>
    <Header onMenu={()=>setMenu(true)}/>
    <Sidebar open={menu} close={()=>setMenu(false)}/>
    <main>
      <section className="market-head">
        <div className="asset-title"><Coin item={markets[0]}/><div><h1>Bitcoin <span>BTC</span></h1><button className="star-btn"><Star size={16}/></button></div></div>
        <div className="asset-actions"><button><ArrowDownLeft size={17}/> Deposit</button><button><ArrowUpRight size={17}/> Withdraw</button><button><Plus size={17}/> Add</button></div>
      </section>
      <section className="market-grid">
        <div className="chart-card">
          <div className="price-row"><div><p>BTC / USD</p><h2>$67,842.10</h2><span className="gain">+$1,876.32 (+2.84%)</span></div><div className="stats"><div><span>24h high</span><strong>$68,204.12</strong></div><div><span>24h low</span><strong>$65,771.84</strong></div><div><span>24h volume</span><strong>$842.6M</strong></div></div></div>
          <div className="period-row"><div>{['1H','1D','1W','1M','1Y','ALL'].map(p=><button key={p} className={period===p?'active':''} onClick={()=>setPeriod(p)}>{p}</button>)}</div><button className="chart-settings"><Settings size={16}/></button></div>
          <Chart/>
        </div>
        <TradePanel/>
      </section>
      <section className="market-table-section">
        <div className="table-head"><h2>Markets</h2><button>View all <ArrowUpRight size={15}/></button></div>
        <div className="market-table"><div className="table-row table-label"><span>Asset</span><span>Price</span><span>24h change</span><span>Market</span></div>
          {coins.map(c=><div className="table-row" key={c[0]}><div className="asset-cell"><Coin item={{[4]:c[4],[5]:c[5]}}/><div><strong>{c[1]}</strong><small>{c[0]}</small></div></div><strong>${c[2]}</strong><span className={c[3].startsWith('+')?'gain':c[3].startsWith('−')?'loss':''}>{c[3]}</span><button>Trade</button></div>)}</div>
      </section>
    </main>
  </>
}

createRoot(document.getElementById('root')).render(<App/>)
