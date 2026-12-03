export type Coin = "ETH" | "BTC" | "HYPE" | "SOL";

export const COINS: Coin[] = ["ETH", "BTC", "HYPE", "SOL"];

export type Market = {
  coin: Coin;
  name: string;
  price: number;
  change24h: number;
  fundingHourly: number;
  openInterest: number;
  volume24h: number;
  maxLeverage: number;
};

