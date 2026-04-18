import pandas as pd
import pandas_ta as ta

def calculate_confluence(df):
    """
    Applies pandas-ta technical indicators (RSI, MACD, Bollinger Bands) 
    to build a confluence score and verdict.
    """
    try:
        # Avoid SettingWithCopy warnings if df is sliced
        df = df.copy()

        # Handle MultiIndex columns often returned by yfinance
        if isinstance(df.columns, pd.MultiIndex):
            # Extract just the top level name if it's there
            df.columns = [col[0] for col in df.columns]

        # Calculate Indicators
        df.ta.rsi(length=14, append=True)
        df.ta.macd(fast=12, slow=26, signal=9, append=True)
        df.ta.bbands(length=20, std=2, append=True)
        
        # Get latest fully-populated row
        latest = df.iloc[-1]
        close_price = float(latest['close'])
        
        rsi_val = float(latest['RSI_14']) if 'RSI_14' in latest else 50.0
        
        # MACD logic check (if exists)
        macd_val = 0
        macd_signal = 0
        if 'MACD_12_26_9' in latest and 'MACDs_12_26_9' in latest:
            macd_val = float(latest['MACD_12_26_9'])
            macd_signal = float(latest['MACDs_12_26_9'])
        
        # Bollinger logic
        bb_upper = float(latest['BBU_20_2.0']) if 'BBU_20_2.0' in latest else close_price * 1.5
        bb_lower = float(latest['BBL_20_2.0']) if 'BBL_20_2.0' in latest else close_price * 0.5
        
        # Scoring Logic
        score = 0
        positives = []
        negatives = []
        
        # RSI Check
        if rsi_val < 30:
            score += 40
            positives.append(f"RSI is extremely oversold ({rsi_val:.1f}). Strong historical bounce zone.")
        elif rsi_val > 70:
            score -= 40
            negatives.append(f"RSI is heavily overbought ({rsi_val:.1f}). Expect imminent rejection.")
        elif 40 <= rsi_val <= 60:
            positives.append("RSI is neutral. Momentum is stable.")
            
        # MACD Check
        if macd_val > macd_signal and macd_val > 0:
            score += 30
            positives.append("MACD shows bullish expanding momentum (Histogram positive).")
        elif macd_val < macd_signal and macd_val < 0:
            score -= 30
            negatives.append("MACD shows accelerating bearish distribution.")
            
        # Bollinger Bands Check
        if close_price <= bb_lower * 1.02:
            score += 30
            positives.append("Price is resting near the bottom Bollinger Band. Statistically probable support.")
        elif close_price >= bb_upper * 0.98:
            score -= 30
            negatives.append("Price is tagging the upper Bollinger Band. Extreme resistance cluster.")
            
        # Final Verdict
        if score >= 50:
            verdict = "BUY / LONG"
        elif score <= -50:
            verdict = "SELL / SHORT"
        else:
            verdict = "WAIT / CHOP"
            
        return {
            "verdict": verdict,
            "score": score,
            "rsi": round(rsi_val, 2),
            "close": round(close_price, 2),
            "positives": positives,
            "negatives": negatives
        }
    except Exception as e:
        raise Exception(f"TA Engine failed: {str(e)}")
