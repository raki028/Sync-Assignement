import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import api from '../lib/api';
import { getSocket } from '../lib/socket';

export default function HomePage() {
  const [feeds, setFeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socketStatus, setSocketStatus] = useState('connecting');

  async function loadFeeds() {
    try {
      setError('');
      const response = await api.get('/feed');
      setFeeds(response.data.feeds || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load feeds');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFeeds();
  }, []);

  useEffect(() => {
    const socket = getSocket();

    function onConnect() {
      setSocketStatus('connected');
    }

    function onDisconnect() {
      setSocketStatus('reconnecting');
    }

    function onReconnect() {
      setSocketStatus('connected');
      loadFeeds();
    }

    function onReconnectAttempt() {
      setSocketStatus('reconnecting');
    }

    function onNewFeed(feed) {
      setFeeds((currentFeeds) => {
        if (currentFeeds.some((item) => item._id === feed._id)) {
          return currentFeeds;
        }

        return [feed, ...currentFeeds].slice(0, 50);
      });
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('feed:created', onNewFeed);
    socket.io.on('reconnect', onReconnect);
    socket.io.on('reconnect_attempt', onReconnectAttempt);

    if (!socket.connected) {
      socket.connect();
    } else {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('feed:created', onNewFeed);
      socket.io.off('reconnect', onReconnect);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
    };
  }, []);

  return (
    <>
      <Head>
        <title>Coaching Feed</title>
      </Head>

      <main className="page">
        <header className="topbar">
          <div>
            <h1>Coaching Feed</h1>
          </div>

          <nav className="nav">
            <span className={`status ${socketStatus}`}>
              <span className="statusDot" />
              {socketStatus}
            </span>
            <Link href="/admin" className="button">
              Admin
            </Link>
          </nav>
        </header>

        {loading && <div className="notice">Loading feeds...</div>}

        {!loading && error && (
          <div className="errorBox">
            <p>{error}</p>
            <button type="button" onClick={loadFeeds}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && feeds.length === 0 && (
          <div className="emptyState">No coaching updates yet.</div>
        )}

        {!loading && !error && (
          <section className="feedList">
            {feeds.map((feed) => (
              <article className="feedCard" key={feed._id}>
                <div className="feedHeader">
                  <div>
                    <p className="feedCategory">{feed.category}</p>
                    <h2>{feed.title}</h2>
                  </div>
                  <time dateTime={feed.createdAt}>{formatDate(feed.createdAt)}</time>
                </div>
                <p className="feedMessage">{feed.message}</p>
                <p className="coach">Coach: {feed.coach}</p>
              </article>
            ))}
          </section>
        )}
      </main>
    </>
  );
}

function formatDate(value) {
  if (!value) {
    return '';
  }

  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value));
}
