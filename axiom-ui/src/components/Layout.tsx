import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { HomeIcon, ListIcon, SettingsIcon, PlusIcon, XIcon } from 'lucide-react';
import { Button } from './ui/Button';
import { useStore } from '../lib/store';
export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const store = useStore();
  const addListing = store.addListing;
  const isDuplicateUrl = store.isDuplicateUrl;
  const loadListings = store.loadListings;
  const error = store.error;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmDup, setConfirmDup] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isDup = url.trim() !== '' && isDuplicateUrl(url);
  useEffect(() => {
    void loadListings();
  }, [loadListings]);
  const closeModal = () => {
    setIsModalOpen(false);
    setUrl('');
    setNotes('');
    setConfirmDup(false);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    if (isDup && !confirmDup) {
      setConfirmDup(true);
      return;
    }
    setIsSubmitting(true);
    try {
      const newId = await addListing({
        listing_url: url,
        user_notes: notes
      });
      closeModal();
      navigate(`/listings/${newId}`);
    } finally {
      setIsSubmitting(false);
    }
  };
  const navItems = [
  {
    name: 'Dashboard',
    href: '/',
    icon: HomeIcon
  },
  {
    name: 'Listings',
    href: '/listings',
    icon: ListIcon
  },
  {
    name: 'Settings',
    href: '/settings',
    icon: SettingsIcon
  }];

  return (
    <div className="flex min-h-screen w-full bg-slate-50">
      <aside className="w-64 border-r border-slate-200 bg-white flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-slate-200">
          <div className="flex items-center gap-2 font-bold text-lg text-slate-900">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
              <HomeIcon className="w-5 h-5" />
            </div>
            <span>Axiom</span>
          </div>
        </div>
        <div className="p-4 flex-1">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
                  
                  <item.icon
                    className={`w-5 h-5 ${isActive ? 'text-slate-900' : 'text-slate-400'}`} />
                  
                  {item.name}
                </Link>);

            })}
          </nav>
        </div>
        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-medium text-sm">
              JD
            </div>
            <div className="text-sm">
              <p className="font-medium text-slate-900">Axiom</p>
              <p className="text-slate-500">Investment Analysis</p>
            </div>
          </div>
        </div>
      </aside>
      <main className="flex-1 flex flex-col">
        <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-8">
          <h1 className="text-xl font-semibold text-slate-900">
            {navItems.find((item) => item.href === location.pathname)?.name ||
            'Listing Detail'}
          </h1>
          <Button className="gap-2" onClick={() => setIsModalOpen(true)}>
            <PlusIcon className="w-4 h-4" />
            New Listing
          </Button>
        </header>
        <div className="flex-1 overflow-auto p-8 relative">
          {error &&
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          }
          <Outlet />
        </div>
      </main>

      {isModalOpen &&
      <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                Add New Listing
              </h2>
              <button
              onClick={closeModal}
              aria-label="Close"
              className="text-slate-400 hover:text-slate-600">
              
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Listing URL
                </label>
                <input
                type="url"
                required
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setConfirmDup(false);
                }}
                placeholder="https://zillow.com/..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
              
                {isDup &&
              <p className="text-xs text-amber-600 mt-1.5">
                    A listing with this URL already exists.{' '}
                    {confirmDup ? 'Submit again to add it anyway.' : ''}
                  </p>
              }
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Looks promising because..."
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 h-24 resize-none" />
              
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Analysis Profile
                </label>
                <input
                type="text"
                value="profile_default"
                readOnly
                className="w-full px-3 py-2 border border-slate-200 rounded-md bg-slate-50 text-slate-500 cursor-not-allowed" />
              
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={closeModal}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ?
                  'Submitting...' :
                  isDup && confirmDup ?
                  'Add Anyway' :
                  'Submit Listing'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>);

}
