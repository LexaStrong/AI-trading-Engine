import pandas as pd
import io

def run_backtest_simulation(csv_string):
    """
    Runs a simple EMA crossover simulation over historical CSV data.
    Requires columns: date, open, high, low, close
    """
    try:
        # Load string into dataframe
        df = pd.read_csv(io.StringIO(csv_string))
        
        # Standardize standard columns to lowercase
        df.columns = [col.lower() for col in df.columns]
        
        if 'close' not in df.columns:
            raise Exception("CSV must contain a 'close' column for prices.")
            
        # Basic Strategy: 20/50 EMA crossover
        df['ema_20'] = df['close'].ewm(span=20, adjust=False).mean()
        df['ema_50'] = df['close'].ewm(span=50, adjust=False).mean()
        
        in_position = False
        entry_price = 0
        
        trades = []
        starting_capital = 10000.0
        capital = starting_capital
        
        for i in range(1, len(df)):
            close_price = df.iloc[i]['close']
            
            # Cross above Buy
            if df.iloc[i]['ema_20'] > df.iloc[i]['ema_50'] and df.iloc[i-1]['ema_20'] <= df.iloc[i-1]['ema_50'] and not in_position:
                in_position = True
                entry_price = close_price
                
            # Cross below Sell
            if df.iloc[i]['ema_20'] < df.iloc[i]['ema_50'] and df.iloc[i-1]['ema_20'] >= df.iloc[i-1]['ema_50'] and in_position:
                in_position = False
                profit = close_price - entry_price
                pct_return = profit / entry_price
                capital += (capital * pct_return)
                trades.append({
                    "entry": entry_price,
                    "exit": close_price,
                    "profit": profit,
                    "pct_return": pct_return
                })
                
        wins = sum(1 for t in trades if t['profit'] > 0)
        total_trades = len(trades)
        win_rate = (wins / total_trades * 100) if total_trades > 0 else 0
        
        total_return = capital - starting_capital
        total_return_pct = (total_return / starting_capital) * 100
        
        return {
            "total_trades": total_trades,
            "win_rate": round(win_rate, 2),
            "starting_capital": starting_capital,
            "ending_capital": round(capital, 2),
            "total_return_pct": round(total_return_pct, 2),
            "strategy": "EMA 20/50 Crossover"
        }
        
    except Exception as e:
        raise Exception(f"Backtest failed: {str(e)}")
