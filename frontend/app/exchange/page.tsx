'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navigation from '@/components/Navigation';
import { api } from '@/lib/api';

const EXCHANGE_RATE_USD_TO_EUR = 0.92;
const EXCHANGE_RATE_EUR_TO_USD = 1 / EXCHANGE_RATE_USD_TO_EUR;

export default function ExchangePage() {
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('EUR');
  const [amount, setAmount] = useState('');
  const [convertedAmount, setConvertedAmount] = useState('0.00');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    // Calculate converted amount when amount or currencies change
    if (amount) {
      const amountNum = parseFloat(amount);
      if (!isNaN(amountNum)) {
        let converted = 0;
        if (fromCurrency === 'USD' && toCurrency === 'EUR') {
          converted = amountNum * EXCHANGE_RATE_USD_TO_EUR;
        } else if (fromCurrency === 'EUR' && toCurrency === 'USD') {
          converted = amountNum * EXCHANGE_RATE_EUR_TO_USD;
        }
        setConvertedAmount(converted.toFixed(2));
      }
    } else {
      setConvertedAmount('0.00');
    }
  }, [amount, fromCurrency, toCurrency]);

  const loadAccounts = async () => {
    try {
      const data = await api.getAccounts();
      setAccounts(data);
    } catch (err) {
      console.error('Failed to load accounts:', err);
    }
  };

  const handleCurrencySwitch = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!amount) {
      setError('Please enter an amount');
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Amount must be a positive number');
      return;
    }

    if (fromCurrency === toCurrency) {
      setError('Cannot exchange to the same currency');
      return;
    }

    // Check if user has sufficient balance
    const account = accounts.find((acc) => acc.currency === fromCurrency);
    if (account && account.balance < amountNum) {
      setError('Insufficient funds');
      return;
    }

    setLoading(true);

    try {
      await api.exchange({
        fromCurrency,
        toCurrency,
        amount: amountNum,
      });
      setSuccess(true);
      setAmount('');
      
      // Reload accounts to show updated balances
      await loadAccounts();

      // Redirect to dashboard after 2 seconds
      setTimeout(() => {
        router.push('/dashboard');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Exchange failed');
    } finally {
      setLoading(false);
    }
  };

  const getBalance = (curr: string) => {
    const account = accounts.find((acc) => acc.currency === curr);
    return account ? Number(account.balance).toFixed(2) : '0.00';
  };

  const getExchangeRate = () => {
    if (fromCurrency === 'USD' && toCurrency === 'EUR') {
      return EXCHANGE_RATE_USD_TO_EUR.toFixed(2);
    } else if (fromCurrency === 'EUR' && toCurrency === 'USD') {
      return EXCHANGE_RATE_EUR_TO_USD.toFixed(2);
    }
    return '1.00';
  };

  return (
    <ProtectedRoute>
      <Navigation />
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="max-w-2xl mx-auto">
            <h1 className="text-3xl font-bold text-gray-900 mb-8">Exchange Currency</h1>

            {success && (
              <div className="mb-4 rounded-md bg-green-50 p-4">
                <div className="text-sm text-green-700">
                  Exchange successful! Redirecting to dashboard...
                </div>
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-md bg-red-50 p-4">
                <div className="text-sm text-red-700">{error}</div>
              </div>
            )}

            <div className="bg-white shadow rounded-lg p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="fromCurrency" className="block text-sm font-medium text-gray-700">
                    From Currency
                  </label>
                  <select
                    id="fromCurrency"
                    value={fromCurrency}
                    onChange={(e) => setFromCurrency(e.target.value)}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                  <p className="mt-1 text-sm text-gray-500">
                    Available balance: {fromCurrency === 'USD' ? '$' : '€'}{getBalance(fromCurrency)}
                  </p>
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleCurrencySwitch}
                    className="p-2 text-indigo-600 hover:text-indigo-500"
                    title="Switch currencies"
                  >
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                    </svg>
                  </button>
                </div>

                <div>
                  <label htmlFor="toCurrency" className="block text-sm font-medium text-gray-700">
                    To Currency
                  </label>
                  <select
                    id="toCurrency"
                    value={toCurrency}
                    onChange={(e) => setToCurrency(e.target.value)}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="amount" className="block text-sm font-medium text-gray-700">
                    Amount
                  </label>
                  <input
                    type="number"
                    id="amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    step="0.01"
                    min="0.01"
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="bg-gray-50 p-4 rounded-md">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-600">Exchange Rate:</span>
                    <span className="text-sm font-medium text-gray-900">
                      1 {fromCurrency} = {getExchangeRate()} {toCurrency}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">You will receive:</span>
                    <span className="text-lg font-semibold text-indigo-600">
                      {toCurrency === 'USD' ? '$' : '€'}{convertedAmount}
                    </span>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                  >
                    {loading ? 'Processing...' : 'Exchange'}
                  </button>
                </div>
              </form>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={() => router.push('/dashboard')}
                  className="text-sm text-indigo-600 hover:text-indigo-500"
                >
                  ← Back to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
