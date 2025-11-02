import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { auth } from '../firebase';
import Footer from '../components/Footer';

function formatDate(value) {
  if (!value) return '';
  if (typeof value.toDate === 'function') return value.toDate().toLocaleDateString();
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000).toLocaleDateString();
  if (typeof value._seconds === 'number') return new Date(value._seconds * 1000).toLocaleDateString();
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === 'number') return value > 1e12 ? new Date(value).toLocaleDateString() : new Date(value * 1000).toLocaleDateString();
  if (typeof value === 'string') {
    const d = new Date(value); if (!Number.isNaN(d.getTime())) return d.toLocaleDateString();
  }
  return '';
}

export default function EditPost() {
  const { id } = useParams();
  const navigate = useNavigate();
  const backendBase = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

  const [post, setPost] = useState(null);
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(u => setUser(u));
    return unsub;
  }, []);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${backendBase.replace(/\/$/, '')}/api/posts/${id}`);
        if (!mounted) return;
        setPost(res.data || null);
        setTitle(res.data?.title || '');
        setExcerpt(res.data?.excerpt || '');
        setBody(res.data?.body || res.data?.content || '');
      } catch (err) {
        console.error('Failed to load post', err);
        if (!mounted) return;
        setError(err.response?.data?.message || err.message || 'Failed to load post');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [backendBase, id]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) {
      setError('You must be signed in to save changes.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const token = await user.getIdToken();
      const payload = { title: title.trim(), excerpt: excerpt.trim(), body: body.trim() };
      await axios.put(`${backendBase.replace(/\/$/, '')}/api/posts/${id}`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate(`/blog/${id}`);
    } catch (err) {
      console.error('Save failed', err);
      setError(err.response?.data?.message || err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ marginTop: 120 }}>
        <div className="text-center">
          <div className="spinner-border text-primary" role="status" />
          <div className="mt-2 text-muted">Loading post…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ marginTop: 70 }}>
      <div className="mb-3">
        <Link to="/blog" className="text-decoration-none text-primary">← Back to posts</Link>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-header bg-primary bg-gradient text-white d-flex justify-content-between align-items-center">
          <div>
            <h3 className="h5 mb-0">{post?.title ? `Edit: ${post.title}` : 'Edit post'}</h3>
            <small className="text-white-50">{formatDate(post?.createdAt)} {post?.category ? `• ${post.category}` : ''}</small>
          </div>
          <div className="text-end">
            {post?.featured && <span className="badge bg-warning text-dark me-2">Featured</span>}
            <span className="badge bg-light text-dark">{post?.views ?? '—'} views</span>
          </div>
        </div>

        <div className="card-body">
          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSave}>
            <div className="mb-3">
              <label className="form-label fw-semibold">Title</label>
              <input
                className="form-control form-control-lg border-primary"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
                placeholder="Enter post title"
              />
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Excerpt</label>
              <input
                className="form-control border-info"
                value={excerpt}
                onChange={e => setExcerpt(e.target.value)}
                placeholder="Short summary (optional)"
              />
              <div className="form-text">Shown on lists. If left empty, a short snippet of the body will be used.</div>
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold">Body</label>
              <textarea
                className="form-control border-secondary"
                rows={10}
                value={body}
                onChange={e => setBody(e.target.value)}
                placeholder="Write the full post content here..."
              />
            </div>

            <div className="d-flex flex-column flex-md-row justify-content-between align-items-center">
              <div className="mb-2 mb-md-0">
                <button
                  className="btn btn-primary btn-lg me-2"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? (<span className="spinner-border spinner-border-sm me-2 text-white" />) : null}
                  Save changes
                </button>

                <Link to={`/blog/${id}`} className="btn btn-outline-secondary btn-lg">Cancel</Link>
              </div>

              <div className="text-muted small text-center text-md-end">
                Last updated: <strong>{formatDate(post?.updatedAt || post?.createdAt)}</strong>
              </div>
            </div>
          </form>
        </div>
      </div>

      <Footer />
    </div>
  );
}