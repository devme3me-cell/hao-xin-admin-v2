'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getProperties, deleteProperty, deleteFile } from '../../../lib/supabase';
import { useAuth, signOut } from '../../../lib/auth';

const statusConfig = {
  pending: { label: '待處理', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.15)' },
  active: { label: '進行中', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.15)' },
  completed: { label: '已成交', color: '#10B981', bg: 'rgba(16, 185, 129, 0.15)' },
};

export default function PropertyListPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [viewMode, setViewMode] = useState('card');
  const [deletingId, setDeletingId] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const logoUrl = '/logo.png';

  useEffect(() => {
    router.prefetch('/dashboard');
  }, [router]);

  const handleLogout = useCallback(async () => {
    try {
      await signOut();
      router.replace('/');
    } catch (error) {}
  }, [router]);

  const loadProperties = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getProperties();
      // Add random status for demo (in real app, this would come from DB)
      const statuses = ['pending', 'active', 'completed'];
      const enrichedData = data.map(item => ({
        ...item,
        status: item.status || statuses[Math.floor(Math.random() * statuses.length)],
      }));
      setProperties(enrichedData);
    } catch (error) {}
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadProperties();
  }, [loadProperties]);

  const handleDelete = useCallback(async (property) => {
    if (!confirm(`確定要刪除「${property.name}${property.title}」的物件嗎？`)) {
      return;
    }

    setDeletingId(property.id);
    try {
      if (property.images && property.images.length > 0) {
        await Promise.all(
          property.images.map(img =>
            img.path ? deleteFile(img.path).catch(() => {}) : Promise.resolve()
          )
        );
      }
      await deleteProperty(property.id);
      setProperties(prev => prev.filter(p => p.id !== property.id));
    } catch (error) {
      alert('刪除失敗，請稍後再試');
    }
    setDeletingId(null);
  }, []);

  const filteredProperties = useMemo(() => {
    const searchLower = searchTerm.toLowerCase();
    return properties.filter(property => {
      const matchesSearch = !searchTerm ||
        property.name?.toLowerCase().includes(searchLower) ||
        property.property?.toLowerCase().includes(searchLower) ||
        property.city?.toLowerCase().includes(searchLower) ||
        property.district?.toLowerCase().includes(searchLower);

      const matchesFilter = filterType === 'all' || property.transaction_type === filterType;

      return matchesSearch && matchesFilter;
    });
  }, [properties, searchTerm, filterType]);

  const kanbanData = useMemo(() => ({
    pending: filteredProperties.filter(item => item.status === 'pending'),
    active: filteredProperties.filter(item => item.status === 'active'),
    completed: filteredProperties.filter(item => item.status === 'completed'),
  }), [filteredProperties]);

  const formatDate = useCallback((dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return `${days} 天前`;

    return date.toLocaleDateString('zh-TW', { month: 'short', day: 'numeric' });
  }, []);

  const StatusBadge = ({ status }) => {
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '4px 10px',
        borderRadius: '20px',
        fontSize: '11px',
        fontWeight: '600',
        background: config.bg,
        color: config.color,
        border: `1px solid ${config.color}30`
      }}>
        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: config.color }} />
        {config.label}
      </span>
    );
  };

  const TypeBadge = ({ type }) => {
    const isSale = type === '售';
    return (
      <span style={{
        padding: '4px 10px',
        borderRadius: '6px',
        fontSize: '11px',
        fontWeight: '700',
        background: isSale ? 'rgba(212, 175, 55, 0.2)' : 'rgba(139, 92, 246, 0.2)',
        color: isSale ? '#D4AF37' : '#8B5CF6',
        border: `1px solid ${isSale ? 'rgba(212, 175, 55, 0.3)' : 'rgba(139, 92, 246, 0.3)'}`,
      }}>
        {type}
      </span>
    );
  };

  // Table View
  const TableView = () => (
    <div style={{
      borderRadius: '20px',
      border: '1px solid rgba(212, 175, 55, 0.12)',
      background: 'rgba(212, 175, 55, 0.02)',
      overflow: 'hidden',
    }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: '700px', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'rgba(212, 175, 55, 0.06)' }}>
              {['圖片', '客戶', '類型', '物件', '地區', '狀態', '日期', '操作'].map(h => (
                <th key={h} style={{
                  padding: '14px 16px',
                  textAlign: 'left',
                  fontSize: '11px',
                  fontWeight: '600',
                  color: '#D4AF37',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredProperties.map((item) => (
              <tr key={item.id} style={{
                borderTop: '1px solid rgba(212, 175, 55, 0.08)',
                opacity: deletingId === item.id ? 0.5 : 1,
              }}>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{
                    width: '56px',
                    height: '40px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    background: 'rgba(212, 175, 55, 0.05)',
                    position: 'relative',
                  }}>
                    {item.images?.[0]?.url ? (
                      <Image src={item.images[0].url} alt="" fill style={{ objectFit: 'cover' }} unoptimized />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(212,175,55,0.3)" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                      </div>
                    )}
                  </div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ color: '#fff', fontWeight: '600', fontSize: '14px' }}>{item.name}</div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>{item.title}</div>
                </td>
                <td style={{ padding: '12px 16px' }}><TypeBadge type={item.transaction_type} /></td>
                <td style={{ padding: '12px 16px', maxWidth: '180px' }}>
                  <div style={{ color: '#fff', fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.property || '-'}</div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ color: '#D4AF37', fontSize: '13px' }}>{item.city}</div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '11px' }}>{item.district}</div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  {item.status === 'completed' ? (
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      border: '2px solid #10B981',
                      borderRadius: '4px',
                      color: '#10B981',
                      fontSize: '11px',
                      fontWeight: '800',
                      letterSpacing: '1px',
                      background: 'rgba(16, 185, 129, 0.1)',
                    }}>
                      已成交
                    </span>
                  ) : (
                    <StatusBadge status={item.status} />
                  )}
                </td>
                <td style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.5)', fontSize: '12px' }}>{formatDate(item.created_at)}</td>
                <td style={{ padding: '12px 16px' }}>
                  <button
                    onClick={() => handleDelete(item)}
                    disabled={deletingId === item.id}
                    style={{
                      padding: '6px 12px',
                      background: 'rgba(244, 67, 54, 0.1)',
                      border: '1px solid rgba(244, 67, 54, 0.2)',
                      borderRadius: '8px',
                      color: '#F44336',
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    刪除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Card View - Masonry Gallery
  const CardView = () => (
    <div className="masonry-gallery" style={{
      columnCount: 3,
      columnGap: '16px',
    }}>
      {filteredProperties.map((item) => (
        <div key={item.id} style={{
          breakInside: 'avoid',
          marginBottom: '16px',
          borderRadius: '16px',
          border: item.status === 'completed'
            ? '2px solid rgba(16, 185, 129, 0.4)'
            : '1px solid rgba(212, 175, 55, 0.12)',
          background: 'linear-gradient(145deg, rgba(20,20,20,0.9) 0%, rgba(15,15,15,0.95) 100%)',
          overflow: 'hidden',
          transition: 'all 0.2s ease',
          opacity: deletingId === item.id ? 0.5 : 1,
        }}>
          {/* Image - Full Dimension */}
          <div style={{ position: 'relative', background: 'rgba(212,175,55,0.03)' }}>
            {item.images?.[0]?.url ? (
              <img
                src={item.images[0].url}
                alt={item.property || ''}
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  cursor: 'pointer',
                }}
                onClick={() => setSelectedImage(item.images[0].url)}
              />
            ) : (
              <div style={{ width: '100%', height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(212,175,55,0.15)" strokeWidth="1"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              </div>
            )}

            {/* Type Badge - only show status badge if not completed */}
            <div style={{ position: 'absolute', top: '10px', left: '10px', display: 'flex', gap: '6px' }}>
              <TypeBadge type={item.transaction_type} />
              {item.status !== 'completed' && <StatusBadge status={item.status} />}
            </div>

            {/* Sold Stamp Overlay for completed items */}
            {item.status === 'completed' && (
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%) rotate(-15deg)',
                padding: '10px 28px',
                border: '4px solid #10B981',
                borderRadius: '8px',
                color: '#10B981',
                fontSize: '26px',
                fontWeight: '900',
                letterSpacing: '6px',
                textShadow: '0 0 15px rgba(16, 185, 129, 0.6)',
                boxShadow: '0 0 30px rgba(16, 185, 129, 0.4)',
                background: 'rgba(0, 0, 0, 0.8)',
                backdropFilter: 'blur(4px)',
                zIndex: 10,
                pointerEvents: 'none',
              }}>
                已成交
              </div>
            )}

            {/* Image count badge */}
            {item.images?.length > 1 && (
              <div style={{
                position: 'absolute',
                bottom: '10px',
                right: '10px',
                padding: '4px 10px',
                background: 'rgba(0,0,0,0.85)',
                backdropFilter: 'blur(8px)',
                borderRadius: '6px',
                fontSize: '12px',
                color: '#D4AF37',
                fontWeight: '600',
              }}>
                +{item.images.length - 1}
              </div>
            )}
          </div>

          {/* Content */}
          <div style={{ padding: '16px' }}>
            <h3 style={{
              color: '#fff',
              fontSize: '15px',
              fontWeight: '600',
              margin: '0 0 8px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {item.property || '未命名物件'}
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '14px', color: 'rgba(255,255,255,0.5)', fontSize: '13px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              {item.city} {item.district}
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '14px',
              borderTop: '1px solid rgba(212,175,55,0.08)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #D4AF37, #C5A028)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#000',
                  fontSize: '13px',
                  fontWeight: '700',
                }}>
                  {item.name?.[0] || '?'}
                </div>
                <div>
                  <div style={{ color: '#fff', fontSize: '13px', fontWeight: '500' }}>{item.name} {item.title}</div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '11px' }}>{formatDate(item.created_at)}</div>
                </div>
              </div>
              <button
                onClick={() => handleDelete(item)}
                disabled={deletingId === item.id}
                style={{
                  padding: '8px',
                  background: 'rgba(244, 67, 54, 0.1)',
                  border: '1px solid rgba(244, 67, 54, 0.2)',
                  borderRadius: '10px',
                  color: '#F44336',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  // Kanban View
  const KanbanView = () => (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 1fr)',
      gap: '16px',
      minHeight: '400px',
    }}>
      {Object.entries(statusConfig).map(([status, config]) => (
        <div key={status} style={{
          borderRadius: '20px',
          border: '1px solid rgba(212, 175, 55, 0.08)',
          background: 'rgba(212, 175, 55, 0.02)',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
            paddingBottom: '12px',
            borderBottom: `2px solid ${config.color}40`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: config.color }} />
              <span style={{ color: '#fff', fontWeight: '600', fontSize: '14px' }}>{config.label}</span>
            </div>
            <span style={{
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: '600',
              background: config.bg,
              color: config.color,
            }}>
              {kanbanData[status].length}
            </span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {kanbanData[status].map((item) => (
              <div key={item.id} style={{
                borderRadius: '14px',
                border: status === 'completed'
                  ? '2px solid rgba(16, 185, 129, 0.3)'
                  : '1px solid rgba(212, 175, 55, 0.1)',
                background: 'rgba(0,0,0,0.3)',
                padding: '12px',
                opacity: deletingId === item.id ? 0.5 : 1,
                position: 'relative',
                overflow: 'hidden',
              }}>
                {/* Sold stamp for completed items */}
                {status === 'completed' && (
                  <div style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%) rotate(-15deg)',
                    padding: '4px 12px',
                    border: '2px solid #10B981',
                    borderRadius: '4px',
                    color: '#10B981',
                    fontSize: '12px',
                    fontWeight: '800',
                    letterSpacing: '2px',
                    background: 'rgba(0, 0, 0, 0.8)',
                    zIndex: 5,
                    pointerEvents: 'none',
                  }}>
                    已成交
                  </div>
                )}
                <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    background: 'rgba(212,175,55,0.05)',
                    flexShrink: 0,
                    position: 'relative',
                  }}>
                    {item.images?.[0]?.url ? (
                      <Image src={item.images[0].url} alt="" fill style={{ objectFit: 'cover' }} unoptimized />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(212,175,55,0.2)" strokeWidth="1"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
                      </div>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      color: '#fff',
                      fontSize: '13px',
                      fontWeight: '600',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginBottom: '6px',
                    }}>
                      {item.property || '未命名'}
                    </div>
                    <TypeBadge type={item.transaction_type} />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                  <span style={{ color: 'rgba(255,255,255,0.5)' }}>{item.name} {item.title}</span>
                  <span style={{ color: 'rgba(255,255,255,0.3)' }}>{formatDate(item.created_at)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(212,175,55,0.08)' }}>
                  <span style={{ color: 'rgba(255,255,255,0.4)' }}>{item.city} {item.district}</span>
                  <button
                    onClick={() => handleDelete(item)}
                    style={{
                      padding: '4px 8px',
                      background: 'rgba(244, 67, 54, 0.1)',
                      border: 'none',
                      borderRadius: '6px',
                      color: '#F44336',
                      fontSize: '10px',
                      cursor: 'pointer',
                    }}
                  >
                    刪除
                  </button>
                </div>
              </div>
            ))}
            {kanbanData[status].length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'rgba(255,255,255,0.3)', fontSize: '13px' }}>
                無資料
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  // Loading skeleton
  const LoadingSkeleton = () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
      {[1,2,3,4,5,6].map(i => (
        <div key={i} style={{
          background: 'rgba(255,255,255,0.02)',
          borderRadius: '20px',
          border: '1px solid rgba(212,175,55,0.08)',
          padding: '16px',
          animation: 'pulse 1.5s ease-in-out infinite',
        }}>
          <div style={{ height: '140px', background: 'rgba(212,175,55,0.05)', borderRadius: '12px', marginBottom: '14px' }} />
          <div style={{ height: '18px', background: 'rgba(212,175,55,0.05)', borderRadius: '6px', marginBottom: '10px', width: '70%' }} />
          <div style={{ height: '14px', background: 'rgba(212,175,55,0.03)', borderRadius: '4px', width: '50%' }} />
        </div>
      ))}
    </div>
  );

  // Empty state
  const EmptyState = () => (
    <div style={{ textAlign: 'center', padding: '80px 20px' }}>
      <div style={{
        width: '80px',
        height: '80px',
        margin: '0 auto 20px',
        background: 'rgba(212, 175, 55, 0.08)',
        borderRadius: '20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(212, 175, 55, 0.4)" strokeWidth="1.5"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
      </div>
      <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '16px', margin: '0 0 8px', fontWeight: '500' }}>
        {searchTerm || filterType !== 'all' ? '找不到符合的資料' : '尚無物件資料'}
      </p>
      <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '13px', margin: 0 }}>
        {searchTerm || filterType !== 'all' ? '請嘗試其他搜尋條件' : '點擊「新增物件」開始建立'}
      </p>
    </div>
  );

  return (
    <div style={{
      minHeight: '100vh',
      minHeight: '100dvh',
      background: 'linear-gradient(180deg, #000000 0%, #0a0a0a 100%)',
      padding: 'clamp(16px, 4vw, 24px)',
      paddingTop: 'max(16px, env(safe-area-inset-top))',
      paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '44px',
              height: '44px',
              background: 'linear-gradient(135deg, #D4AF37 0%, #E8C547 50%, #C5A028 100%)',
              borderRadius: '12px',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 6px 20px rgba(212, 175, 55, 0.3)',
            }}>
              <Image src={logoUrl} alt="Logo" fill style={{ objectFit: 'contain', padding: '6px' }} unoptimized />
            </div>
            <div>
              <h1 style={{ color: '#D4AF37', fontSize: 'clamp(20px, 5vw, 24px)', fontWeight: '700', margin: 0 }}>物件列表</h1>
              <p style={{ color: 'rgba(212, 175, 55, 0.45)', fontSize: '12px', margin: 0 }}>共 {filteredProperties.length} 筆資料</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Link href="/dashboard" style={{
              padding: '10px 16px',
              background: 'linear-gradient(135deg, #D4AF37 0%, #E8C547 50%, #C5A028 100%)',
              borderRadius: '12px',
              color: '#000',
              fontSize: '13px',
              fontWeight: '700',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 16px rgba(212, 175, 55, 0.3)',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              新增物件
            </Link>

            {/* User Menu */}
            <div style={{ position: 'relative' }}>
              <button onClick={() => setShowUserMenu(!showUserMenu)} style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'rgba(212, 175, 55, 0.08)',
                border: '1px solid rgba(212, 175, 55, 0.2)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </button>
              {showUserMenu && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: '8px',
                  background: 'rgba(20, 20, 20, 0.98)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(212, 175, 55, 0.15)',
                  borderRadius: '16px',
                  padding: '8px',
                  minWidth: '180px',
                  boxShadow: '0 16px 48px rgba(0, 0, 0, 0.5)',
                  zIndex: 100,
                }}>
                  <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(212, 175, 55, 0.1)', marginBottom: '8px' }}>
                    <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '10px', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '1px' }}>登入帳號</p>
                    <p style={{ color: '#D4AF37', fontSize: '13px', margin: 0, fontWeight: '500', wordBreak: 'break-all' }}>{user?.email || '使用者'}</p>
                  </div>
                  <button onClick={handleLogout} style={{
                    width: '100%',
                    padding: '12px 14px',
                    background: 'rgba(244, 67, 54, 0.1)',
                    border: '1px solid rgba(244, 67, 54, 0.2)',
                    borderRadius: '10px',
                    color: '#F44336',
                    fontSize: '13px',
                    fontWeight: '500',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                    登出
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div style={{
          borderRadius: '20px',
          border: '1px solid rgba(212, 175, 55, 0.1)',
          background: 'rgba(212, 175, 55, 0.02)',
          padding: '16px',
          marginBottom: '20px',
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* Search */}
            <div style={{ position: 'relative', flex: '1 1 200px', minWidth: '180px', maxWidth: '320px' }}>
              <svg style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(212,175,55,0.4)' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                placeholder="搜尋..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px 12px 42px',
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1.5px solid rgba(212, 175, 55, 0.12)',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </div>

            {/* Filters */}
            <div style={{ display: 'flex', gap: '6px' }}>
              {[{ v: 'all', l: '全部' }, { v: '售', l: '出售' }, { v: '收', l: '收購' }].map(({ v, l }) => (
                <button
                  key={v}
                  onClick={() => setFilterType(v)}
                  style={{
                    padding: '10px 16px',
                    background: filterType === v ? 'rgba(212, 175, 55, 0.15)' : 'transparent',
                    border: `1.5px solid ${filterType === v ? '#D4AF37' : 'rgba(212, 175, 55, 0.15)'}`,
                    borderRadius: '10px',
                    color: filterType === v ? '#D4AF37' : 'rgba(255,255,255,0.5)',
                    fontSize: '13px',
                    fontWeight: '500',
                    cursor: 'pointer',
                  }}
                >
                  {l}
                </button>
              ))}
            </div>

            {/* View Toggle */}
            <div style={{ display: 'flex', gap: '4px', padding: '4px', borderRadius: '12px', background: 'rgba(212,175,55,0.05)', border: '1px solid rgba(212,175,55,0.1)' }}>
              {[
                { m: 'table', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg> },
                { m: 'card', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
                { m: 'kanban', icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="5" height="18" rx="1"/><rect x="10" y="3" width="5" height="12" rx="1"/><rect x="17" y="3" width="5" height="8" rx="1"/></svg> },
              ].map(({ m, icon }) => (
                <button
                  key={m}
                  onClick={() => setViewMode(m)}
                  style={{
                    padding: '8px 12px',
                    background: viewMode === m ? 'rgba(212, 175, 55, 0.2)' : 'transparent',
                    border: 'none',
                    borderRadius: '8px',
                    color: viewMode === m ? '#D4AF37' : 'rgba(255,255,255,0.4)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {icon}
                </button>
              ))}
            </div>

            {/* Refresh */}
            <button onClick={loadProperties} disabled={isLoading} style={{
              padding: '10px',
              background: 'rgba(255,255,255,0.02)',
              border: '1.5px solid rgba(212,175,55,0.1)',
              borderRadius: '10px',
              color: 'rgba(212,175,55,0.6)',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: isLoading ? 'spin 1s linear infinite' : 'none' }}>
                <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        {isLoading ? <LoadingSkeleton /> :
         filteredProperties.length === 0 ? <EmptyState /> :
         viewMode === 'table' ? <TableView /> :
         viewMode === 'card' ? <CardView /> :
         <KanbanView />}

        {/* Footer */}
        <p style={{ textAlign: 'center', color: 'rgba(212, 175, 55, 0.2)', fontSize: '11px', marginTop: '32px' }}>
          © 2025 壕芯實業
        </p>
      </div>

      {/* Image Modal */}
      {selectedImage && (
        <div onClick={() => setSelectedImage(null)} style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px',
        }}>
          <button onClick={() => setSelectedImage(null)} style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            width: '44px',
            height: '44px',
            background: 'rgba(255,255,255,0.1)',
            border: 'none',
            borderRadius: '50%',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
          <Image src={selectedImage} alt="Preview" width={800} height={600} style={{ objectFit: 'contain', maxWidth: '100%', maxHeight: '85vh', borderRadius: '12px' }} unoptimized />
        </div>
      )}

      <style jsx global>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
      `}</style>
    </div>
  );
}
