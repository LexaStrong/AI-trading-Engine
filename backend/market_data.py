import yfinance as yf
import pandas as pd

def fetch_live_data(ticker, period="100d", interval="1d"):
    """
    Fetches historical candlestick data for a ticker using yfinance.
    Returns a pandas DataFrame.
    """
    try:
        # Standardize ticker formatting (crypto often needs -USD)
        if "USD" in ticker and "-" not in ticker:
            ticker = ticker.replace("USD", "-USD")
            
        data = yf.download(tickers=ticker, period=period, interval=interval)
        
        if data.empty:
            raise Exception("No data found, symbol may be delisted or invalid.")
            
        # Clean up columns (ensure lowercase standard)
        data = data.rename(columns={
            "Open": "open",
            "High": "high",
            "Low": "low",
            "Close": "close",
            "Volume": "volume"
        })
        
        return data
        
    except Exception as e:
        raise Exception(f"Failed to fetch market data: {str(e)}")
