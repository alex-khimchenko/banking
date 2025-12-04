'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navigation from '@/components/Navigation';
import { api } from '@/lib/api';
import Link from 'next/link';

interface Account {
  id: string;
  currency: string;
  balance: number;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  description: string;
  createdAt: string;
}

export default function DashboardPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [accountsData, transactionsData] = await Promise.all([
        api.getAccounts(),
        api.getTransactions({ limit: 5 }),
      ]);
      setAccounts(accountsData);
      setRecentTransactions(transactionsData.transactions || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    const symbol = currency === 'USD' ? '$' : '€';
    return `${symbol}${Number(amount).toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <ProtectedRoute>
      <Navigation />
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>

          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12">
              <div className="text-lg text-gray-600">Loading...</div>
            </div>
          ) : (
            <>
              {/* Account Balances */}
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Account Balances</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {accounts.map((account) => (
                    <div
                      key={account.id}
                      className="bg-white overflow-hidden shadow rounded-lg"
                    >
                      <div className="px-4 py-5 sm:p-6">
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          {account.currency} Account
                        </dt>
                        <dd className="mt-1 text-3xl font-semibold text-gray-900">
                          {formatCurrency(account.balance, account.currency)}
                        </dd>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Link
                    href="/transfer"
                    className="block bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
                  >
                    <div className="px-4 py-5 sm:p-6">
                      <h3 className="text-lg font-medium text-indigo-600">Transfer Money</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Send money to another user
                      </p>
                    </div>
                  </Link>
                  <Link
                    href="/exchange"
                    className="block bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
                  >
                    <div className="px-4 py-5 sm:p-6">
                      <h3 className="text-lg font-medium text-indigo-600">Exchange Currency</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Convert between USD and EUR
                      </p>
                    </div>
                  </Link>
                </div>
              </div>

              {/* Recent Transactions */}
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">Recent Transactions</h2>
                  <Link
                    href="/transactions"
                    className="text-sm text-indigo-600 hover:text-indigo-500"
                  >
                    View all
                  </Link>
                </div>
                <div className="bg-white shadow overflow-hidden sm:rounded-md">
                  {recentTransactions.length === 0 ? (
                    <div className="px-4 py-5 sm:p-6 text-center text-gray-500">
                      No transactions yet
                    </div>
                  ) : (
                    <ul className="divide-y divide-gray-200">
                      {recentTransactions.map((transaction) => (
                        <li key={transaction.id}>
                          <div className="px-4 py-4 sm:px-6">
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-gray-900 truncate">
                                  {transaction.type}
                                </p>
                                <p className="text-sm text-gray-500">
                                  {transaction.description}
                                </p>
                                <p className="text-xs text-gray-400 mt-1">
                                  {formatDate(transaction.createdAt)}
                                </p>
                              </div>
                              <div className="ml-4 flex-shrink-0 text-right">
                                <p className="text-sm font-semibold text-gray-900">
                                  {formatCurrency(transaction.amount, transaction.currency)}
                                </p>
                                <p className={`text-xs ${
                                  transaction.status === 'COMPLETED'
                                    ? 'text-green-600'
                                    : 'text-yellow-600'
                                }`}>
                                  {transaction.status}
                                </p>
                              </div>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
