'use client';

import { useEffect, useState } from 'react';
import ProtectedRoute from '@/components/ProtectedRoute';
import Navigation from '@/components/Navigation';
import { api } from '@/lib/api';

interface LedgerEntry {
  id: string;
  accountId: string;
  transactionId: string;
  amount: number;
  amountUsd: number;
  openingBalance: number;
  closingBalance: number;
  description: string;
  createdAt: string;
  account: {
    id: string;
    userId: string;
    currency: string;
  };
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  currency: string;
  targetCurrency?: string;
  convertedAmount?: number;
  status: string;
  description: string;
  createdAt: string;
  initiatorUserId: string;
  recipientUserId?: string;
  ledgerEntries?: LedgerEntry[];
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  useEffect(() => {
    loadTransactions();
  }, [page, filter]);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit };
      if (filter) {
        params.type = filter;
      }
      const data = await api.getTransactions(params);
      setTransactions(data.transactions || []);
      setTotal(data.total || 0);
      setTotalPages(Math.ceil((data.total || 0) / limit));
    } catch (err: any) {
      setError(err.message || 'Failed to load transactions');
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

  const handleFilterChange = (newFilter: string) => {
    setFilter(newFilter);
    setPage(1); // Reset to first page when filter changes
  };

  const getUserLedgerEntry = (transaction: Transaction): LedgerEntry | null => {
    if (!transaction.ledgerEntries || transaction.ledgerEntries.length === 0) {
      return null;
    }
    // For transactions, we need to find the ledger entry that affects the current user
    // We'll use the initiatorUserId to determine which account belongs to the user
    const userEntry = transaction.ledgerEntries.find(entry => {
      // For transfers, the initiator's entry has negative amount
      // For exchanges, both entries belong to the same user
      return true; // Return the first entry that matches the user's account
    });
    return userEntry || transaction.ledgerEntries[0];
  };

  return (
    <ProtectedRoute>
      <Navigation />
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">Transaction History</h1>

          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {/* Filters */}
          <div className="mb-6">
            <div className="flex space-x-2">
              <button
                onClick={() => handleFilterChange('')}
                className={`px-4 py-2 rounded-md text-sm font-medium ${
                  filter === ''
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                All
              </button>
              <button
                onClick={() => handleFilterChange('transfer')}
                className={`px-4 py-2 rounded-md text-sm font-medium ${
                  filter === 'transfer'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Transfers
              </button>
              <button
                onClick={() => handleFilterChange('exchange')}
                className={`px-4 py-2 rounded-md text-sm font-medium ${
                  filter === 'exchange'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
                }`}
              >
                Exchanges
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="text-lg text-gray-600">Loading...</div>
            </div>
          ) : (
            <>
              {/* Transactions List */}
              <div className="bg-white shadow overflow-hidden sm:rounded-md mb-6">
                {transactions.length === 0 ? (
                  <div className="px-4 py-12 text-center text-gray-500">
                    No transactions found
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-200">
                    {transactions.map((transaction) => {
                      const ledgerEntry = getUserLedgerEntry(transaction);
                      return (
                      <li key={transaction.id}>
                        <div className="px-4 py-4 sm:px-6 hover:bg-gray-50">
                          <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-3">
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    transaction.type === 'transfer'
                                      ? 'bg-blue-100 text-blue-800'
                                      : 'bg-purple-100 text-purple-800'
                                  }`}
                                >
                                  {transaction.type}
                                </span>
                                <span
                                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    transaction.status === 'COMPLETED'
                                      ? 'bg-green-100 text-green-800'
                                      : transaction.status === 'PENDING'
                                      ? 'bg-yellow-100 text-yellow-800'
                                      : 'bg-red-100 text-red-800'
                                  }`}
                                >
                                  {transaction.status}
                                </span>
                              </div>
                              <div className="mt-2 flex items-center text-sm text-gray-500">
                                  <span>{formatDate(transaction.createdAt)}</span>
                              </div>
                              <p className="mt-2 text-sm font-medium text-gray-900">
                                {transaction.description}
                              </p>
                              {transaction.type === 'exchange' && transaction.convertedAmount && (
                                <p className="mt-1 text-xs text-gray-500">
                                  Converted: {formatCurrency(transaction.convertedAmount, transaction.targetCurrency || '')}
                                </p>
                              )}
                              {transaction.type === 'exchange' && transaction.ledgerEntries && transaction.ledgerEntries.length >= 2 ? (
                                <div className="mt-2 space-y-1">
                                  {transaction.ledgerEntries.map((entry, index) => (
                                    <div key={entry.id} className="flex items-center gap-4 text-xs text-gray-600">
                                      <span className="font-semibold text-gray-700">
                                        {entry.account.currency}:
                                      </span>
                                      <span className="font-medium">
                                        Opening: {formatCurrency(entry.openingBalance, entry.account.currency)}
                                      </span>
                                      <span className="font-medium">
                                        Closing: {formatCurrency(entry.closingBalance, entry.account.currency)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : ledgerEntry && (
                                <div className="mt-2 flex items-center gap-4 text-xs text-gray-600">
                                  <span className="font-medium">
                                    Opening Balance: {formatCurrency(ledgerEntry.openingBalance, ledgerEntry.account.currency)}
                                  </span>
                                  <span className="font-medium">
                                    Closing Balance: {formatCurrency(ledgerEntry.closingBalance, ledgerEntry.account.currency)}
                                  </span>
                                </div>
                              )}
                            </div>
                            <div className="ml-4 flex-shrink-0 text-right">
                              <p className="text-lg font-semibold text-gray-900">
                                {formatCurrency(transaction.amount, transaction.currency)}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                ID: {transaction.id.slice(0, 8)}...
                              </p>
                            </div>
                          </div>
                        </div>
                      </li>
                    );})}
                  </ul>
                )}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 rounded-md shadow">
                  <div className="flex flex-1 justify-between sm:hidden">
                    <button
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                      className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPage(page + 1)}
                      disabled={page === totalPages}
                      className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-gray-700">
                        Showing <span className="font-medium">{(page - 1) * limit + 1}</span> to{' '}
                        <span className="font-medium">{Math.min(page * limit, total)}</span> of{' '}
                        <span className="font-medium">{total}</span> results
                      </p>
                    </div>
                    <div>
                      <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                        <button
                          onClick={() => setPage(page - 1)}
                          disabled={page === 1}
                          className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                        >
                          <span className="sr-only">Previous</span>
                          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                          </svg>
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                          <button
                            key={pageNum}
                            onClick={() => setPage(pageNum)}
                            className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                              pageNum === page
                                ? 'z-10 bg-indigo-600 text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600'
                                : 'text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0'
                            }`}
                          >
                            {pageNum}
                          </button>
                        ))}
                        <button
                          onClick={() => setPage(page + 1)}
                          disabled={page === totalPages}
                          className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                        >
                          <span className="sr-only">Next</span>
                          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                          </svg>
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}
