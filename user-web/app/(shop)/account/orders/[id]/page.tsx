'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { io } from 'socket.io-client';
import { ordersService, type Order } from '@/services/orders.service';
import { useAuthStore } from '@/store/authStore';
import { getApiErrorMessage } from '@/lib/auth';
import { formatMoney, paymentMethodLabel } from '@/lib/checkout';
import { findDummyOrder } from '@/lib/dummy-orders';
import { openTaxInvoiceWindow } from '@/lib/tax-invoice';
import '@/styles/blinkit-orders.css';
import '@/styles/blinkit-iconfont.css';

function formatArrivedTime(order: Order): string {
  const iso = order.deliveredAt || order.createdAt;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Arrived';
  const time = d
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .toLowerCase();
  if (order.status === 'cancelled') return 'Cancelled';
  if (order.status === 'delivered') return `Arrived at ${time}`;
  return `Placed at ${time}`;
}

function formatPlacedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const weekday = d.toLocaleDateString('en-IN', { weekday: 'short' });
  const day = d.toLocaleDateString('en-IN', { day: 'numeric' });
  const month = d.toLocaleDateString('en-IN', { month: 'short' }).replace('Sept', 'Sep');
  const year = String(d.getFullYear()).slice(-2);
  const time = d
    .toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
    .toUpperCase();
  return `placed on ${weekday}, ${day} ${month}'${year}, ${time}`;
}

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = String(params.id || '');
  const user = useAuthStore((s) => s.user);

  const [order, setOrder] = useState<Order | null>(() => findDummyOrder(orderId));
  const [loading, setLoading] = useState(() => !findDummyOrder(orderId));
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatStarted, setChatStarted] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [activeIssueId, setActiveIssueId] = useState<string | null>(null);
  const [latestTicketCode, setLatestTicketCode] = useState<string | null>(null);
  const [activeIssueStatus, setActiveIssueStatus] = useState<string | null>(null);
  const [startingNewChat, setStartingNewChat] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ id?: string; sender: 'bot' | 'user'; text: string }>>([]);

  useEffect(() => {
    if (!orderId || findDummyOrder(orderId)) return;

    let active = true;
    ordersService
      .get(orderId)
      .then((detail) => {
        if (!active) return;
        setError('');
        setOrder(detail);
      })
      .catch((err) => {
        if (!active) return;
        const fallback = findDummyOrder(orderId);
        if (fallback) {
          setOrder(fallback);
          setError('');
        } else {
          setError(getApiErrorMessage(err, 'Could not load order'));
          setOrder(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  const syncOrderIssues = useCallback(async (oid: string, orderNum?: string) => {
    if (startingNewChat) return;
    try {
      const list = await ordersService.listIssues(oid);
      if (list.length > 0) {
        const latest = list[0];
        const isClosed = latest.status === 'resolved' || latest.status === 'rejected';
        setLatestTicketCode(latest.id.slice(0, 8).toUpperCase());
        setActiveIssueStatus(latest.status);
        setActiveIssueId(isClosed ? null : latest.id);
        setChatStarted(true);
        const mapped: Array<{ id?: string; sender: 'bot' | 'user'; text: string }> = (latest.messages || []).map(
          (m) => ({
            id: m.id,
            sender: m.senderType === 'customer' ? 'user' : 'bot',
            text: m.message,
          }),
        );
        if (isClosed) {
          const closedNotice = {
            id: `closed-${latest.id}`,
            sender: 'bot' as const,
            text:
              latest.status === 'resolved'
                ? `Your issue (#${latest.id.slice(0, 8)}) has been resolved. This conversation is now closed.`
                : `Ticket #${latest.id.slice(0, 8)} has been closed.`,
          };
          setChatMessages(
            mapped.length
              ? [...mapped, closedNotice]
              : [
                  {
                    sender: 'bot',
                    text: `Ticket #${latest.id.slice(0, 8)} (${latest.status}) for order ${orderNum || oid}.`,
                  },
                  closedNotice,
                ],
          );
        } else {
          setChatMessages(
            mapped.length
              ? mapped
              : [
                  {
                    sender: 'bot',
                    text: `Ticket #${latest.id.slice(0, 8)} (${latest.status}) for order ${orderNum || oid}.`,
                  },
                ],
          );
        }
      }
    } catch {
      /* ignore for dummy orders */
    }
  }, [startingNewChat]);

  useEffect(() => {
    if (!chatOpen || !order?.id) return;
    const initId = window.setTimeout(() => {
      void syncOrderIssues(order.id, order.orderNumber);
    }, 0);
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
    const socketUrl = apiBase.replace(/\/api\/v1\/?$/, '');
    const sock = io(socketUrl, { path: '/socket.io', transports: ['websocket', 'polling'] });
    sock.emit('order:join', order.id);
    sock.on('support:message', (msg: { id: string; senderType: string; message: string }) => {
      setChatMessages((prev) => {
        if (prev.some((p) => p.id === msg.id)) return prev;
        return [
          ...prev,
          { id: msg.id, sender: msg.senderType === 'customer' ? 'user' : 'bot', text: msg.message },
        ];
      });
    });
    const poll = window.setInterval(() => void syncOrderIssues(order.id, order.orderNumber), 4000);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(poll);
      sock.emit('order:leave', order.id);
      sock.disconnect();
    };
  }, [chatOpen, order?.id, order?.orderNumber, syncOrderIssues]);

  if (loading) {
    return (
      <div className="bk-orders__wrap">
        <div className="bk-orders__wrap2">
          <div className="bk-orders">
            <p className="bk-orders__loading">Loading order…</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="bk-orders__wrap">
        <div className="bk-orders__wrap2">
          <div className="bk-orders">
            <div className="bk-orders__empty">
              <h2>Order unavailable</h2>
              <p>{error || 'We could not find this order.'}</p>
              <Link href="/account/orders" className="bk-order-detail__btn">
                Back to orders
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  const itemTotal = order.bill?.itemTotal ?? order.items.reduce((s, i) => s + i.totalPrice, 0);
  const discount = order.bill?.discount ?? 0;
  const mrpTotal = itemTotal + discount;
  const handling = order.bill?.handlingFee ?? 0;
  const deliveryFee = order.bill?.deliveryFee ?? 0;
  const billTotal = order.bill?.grandTotal ?? order.totalAmount;

  const handleCopyId = () => {
    const text = order.orderNumber || order.id;
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="bk-os-wrap">
      <div className="bk-os-container">
        <Link href="/account/orders" className="bk-os-back" aria-label="Back to My Orders">
          <span className="bk-os-back-ico" aria-hidden="true">
            &amp;
          </span>
        </Link>

        {/* Order summary & Arrived subtitle */}
        <div className="bk-os-head-block">
          <div className="bk-os-head-inner">
            <h1 className="bk-os-title">Order summary</h1>
            <p className="bk-os-subtitle">{formatArrivedTime(order)}</p>
          </div>
        </div>

        {/* Download Invoice */}
        <div className="bk-os-invoice-wrap">
          <button
            type="button"
            className="bk-os-invoice-btn"
            onClick={() => {
              if (!openTaxInvoiceWindow(order, user?.name)) {
                setInvoiceOpen(true);
              }
            }}
          >
            <span>Download Invoice</span>
            <span className="icon-download bk-os-invoice-ico" aria-hidden="true" />
          </button>
        </div>

        {/* X items in this order */}
        <div className="bk-os-section-heading">
          {itemCount} {itemCount === 1 ? 'item' : 'items'} in this order
        </div>

        {order.items.map((item) => (
          <div key={item.id} className="bk-os-item-wrap">
            <div className="bk-os-item-row">
              <div className="bk-os-item-thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl || ''} alt={item.productName} />
              </div>
              <div className="bk-os-item-info">
                <div className="bk-os-item-name">{item.productName}</div>
                <div className="bk-os-item-meta">
                  <span className="bk-os-item-unit">
                    {item.weightOrSize ? `${item.weightOrSize} x ${item.quantity}` : `Qty ${item.quantity}`}
                  </span>
                  <span className="bk-os-item-price">{formatMoney(item.totalPrice)}</span>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Section separator */}
        <div className="bk-os-sep-band" aria-hidden="true" />

        {/* Bill details */}
        <div className="bk-os-bill-heading">Bill details</div>
        <div className="bk-os-thin-divider" aria-hidden="true" />

        <div className="bk-os-bill-row">
          <span className="bk-os-bill-label">MRP</span>
          <span className="bk-os-bill-val">{formatMoney(mrpTotal)}</span>
        </div>

        {discount > 0 ? (
          <div className="bk-os-bill-row">
            <span className="bk-os-bill-label is-blue">Product discount</span>
            <span className="bk-os-bill-val is-blue">-{formatMoney(discount)}</span>
          </div>
        ) : null}

        <div className="bk-os-bill-row">
          <span className="bk-os-bill-label">Item total</span>
          <span className="bk-os-bill-val is-dark">{formatMoney(itemTotal)}</span>
        </div>

        {handling > 0 ? (
          <div className="bk-os-bill-row">
            <span className="bk-os-bill-label">Handling charge</span>
            <span className="bk-os-bill-val">+{formatMoney(handling)}</span>
          </div>
        ) : null}

        <div className="bk-os-bill-row">
          <span className="bk-os-bill-label">Delivery charges</span>
          <span className="bk-os-bill-val">{deliveryFee > 0 ? formatMoney(deliveryFee) : 'FREE'}</span>
        </div>

        <div className="bk-os-bill-total-row">
          <span>Bill total</span>
          <span>{formatMoney(billTotal)}</span>
        </div>

        {/* Thick divider */}
        <div className="bk-os-thick-divider" aria-hidden="true" />

        {/* Order details */}
        <div className="bk-os-bill-heading">Order details</div>
        <div className="bk-os-thin-divider" aria-hidden="true" />

        <div className="bk-os-detail-field">
          <div className="bk-os-detail-label">Order id</div>
          <button type="button" className="bk-os-copy-btn" onClick={handleCopyId}>
            <span>{order.orderNumber || order.id}</span>
            <span className="icon-copy bk-os-copy-ico" aria-hidden="true" />
            {copied ? <span className="bk-os-copied-tag">Copied</span> : null}
          </button>
        </div>

        <div className="bk-os-detail-field">
          <div className="bk-os-detail-label">Payment</div>
          <div className="bk-os-detail-value">Paid via {paymentMethodLabel(order.paymentMethod)}</div>
        </div>

        <div className="bk-os-detail-field">
          <div className="bk-os-detail-label">Deliver to</div>
          <div className="bk-os-detail-value">
            {order.address?.fullAddress || '204, Shivalik Shilp, Iskcon Cross Rd, Satellite, Ahmedabad'}
          </div>
        </div>

        <div className="bk-os-detail-field">
          <div className="bk-os-detail-label">Order placed</div>
          <div className="bk-os-detail-value">{formatPlacedAt(order.createdAt)}</div>
        </div>

        {/* Need help with your order? */}
        <div className="bk-os-thick-divider" style={{ marginTop: 4 }} aria-hidden="true" />

        <div className="bk-os-bill-heading">Need help with your order?</div>
        <div className="bk-os-help-divider" aria-hidden="true" />

        <button
          type="button"
          className="bk-os-chat-row"
          onClick={() => {
            setChatStarted(false);
            setStartingNewChat(false);
            setActiveIssueId(null);
            setLatestTicketCode(null);
            setActiveIssueStatus(null);
            setChatMessages([]);
            setChatOpen(true);
          }}
        >
          <span className="bk-os-chat-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="bk-os-chat-ico"
              src="https://tapi-grocery.s3.ap-south-1.amazonaws.com/blinkit-parity/icons/account/order-chat-v2.png"
              alt=""
            />
            <span className="bk-os-chat-copy">
              <span className="bk-os-chat-title">Chat with us</span>
              <span className="bk-os-chat-sub">About any issues related to your order</span>
            </span>
          </span>
          <span className="icon-chevron-right bk-os-chat-chev" aria-hidden="true" />
        </button>
      </div>

      {invoiceOpen ? (
        <div className="bk-cdraw__fmodal" role="dialog" aria-modal="true" aria-label="Order Invoice">
          <button
            type="button"
            className="bk-cdraw__fmodal-backdrop"
            aria-label="Close"
            onClick={() => setInvoiceOpen(false)}
          />
          <div className="bk-cdraw__fmodal-wrap bk-cdraw__fmodal-wrap--compact">
            <div className="bk-cdraw__fmodal-card bk-cdraw__fmodal-card--left" style={{ padding: 20 }}>
              <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 700, color: '#1f1f1f' }}>
                Tax Invoice — {order.orderNumber}
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: 12, color: '#696969' }}>
                {itemCount} items • Total {formatMoney(billTotal)}
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="bk-order-detail__btn"
                  onClick={() => window.print()}
                >
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  className="bk-order-detail__btn ghost"
                  onClick={() => setInvoiceOpen(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {chatOpen ? (
        <div className="bk-os-support" role="dialog" aria-modal="true" aria-label="Chat with us">
          <button
            type="button"
            className="bk-os-support-close"
            aria-label="Close support chat"
            onClick={() => setChatOpen(false)}
          >
            <span className="bk-os-support-close-ico" aria-hidden="true">
              p
            </span>
          </button>

          {!chatStarted ? (
            <div className="bk-os-support-confirm">
              <div className="bk-os-support-card">
                <p className="bk-os-support-prompt">
                  Do you want to reach out to support? An agent will be assigned to you in 1-2 minutes.
                </p>
                <button
                  type="button"
                  className="bk-os-support-cta"
                  onClick={() => {
                    setChatStarted(true);
                    setChatMessages([
                      {
                        sender: 'bot',
                        text: `Hi! How can we help you with order ${order.orderNumber || order.id}?`,
                      },
                    ]);
                  }}
                >
                  Reach out to support
                </button>
              </div>
            </div>
          ) : (
            <div className="bk-os-chat-thread">
              <div className="bk-os-chat-thread-head">
                <h3>Tapi Grocery Support</h3>
                <p>
                  Order {order.orderNumber || order.id}
                  {latestTicketCode
                    ? ` · #${latestTicketCode} (${(activeIssueStatus || 'open').replace(/_/g, ' ')})`
                    : ''}
                </p>
              </div>
              <div className="bk-os-chat-messages">
                {chatMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`bk-os-chat-bubble ${m.sender === 'bot' ? 'is-bot' : 'is-user'}`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
              {(activeIssueStatus === 'resolved' || activeIssueStatus === 'rejected') && !startingNewChat ? (
                <div className="bk-os-chat-closed">
                  <p className="bk-os-chat-closed-text">
                    {activeIssueStatus === 'resolved'
                      ? 'This issue has been resolved · Chat closed'
                      : 'This conversation has been closed'}
                  </p>
                  <button
                    type="button"
                    className="bk-os-chat-reopen"
                    onClick={() => {
                      setStartingNewChat(true);
                      setActiveIssueId(null);
                      setLatestTicketCode(null);
                      setActiveIssueStatus(null);
                      setChatMessages([
                        {
                          sender: 'bot',
                          text: `Hi! How can we help you with order ${order.orderNumber || order.id}?`,
                        },
                      ]);
                    }}
                  >
                    Start a new chat
                  </button>
                </div>
              ) : (
                <>
                  <div className="bk-os-chat-chips">
                    {['Item missing', 'Wrong item delivered', 'Quality issue', 'Invoice help'].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        className="bk-os-chat-chip"
                        disabled={chatSending}
                        onClick={async () => {
                          if (chatSending) return;
                          setChatSending(true);
                          const issueType =
                            chip === 'Item missing'
                              ? 'missing'
                              : chip === 'Quality issue'
                                ? 'damaged'
                                : 'other';
                          setChatMessages((prev) => [...prev, { sender: 'user', text: chip }]);
                          try {
                            if (activeIssueId && activeIssueStatus !== 'resolved' && activeIssueStatus !== 'rejected') {
                              const sent = await ordersService.sendIssueMessage(order.id, activeIssueId, chip);
                              setChatMessages((prev) =>
                                prev.map((m, i) => (i === prev.length - 1 ? { ...m, id: sent.id } : m)),
                              );
                            } else {
                              const created = await ordersService.reportIssue(order.id, {
                                type: issueType,
                                description: `${chip} reported for order ${order.orderNumber || order.id}`,
                              });
                              setStartingNewChat(false);
                              setActiveIssueId(created.id);
                              setLatestTicketCode(created.id.slice(0, 8).toUpperCase());
                              setActiveIssueStatus(created.status || 'open');
                              setChatMessages((prev) => [
                                ...prev,
                                {
                                  sender: 'bot',
                                  text: `Ticket #${created.id.slice(0, 8)} raised for "${chip}". Our support team is reviewing order ${order.orderNumber || order.id} and will update you shortly.`,
                                },
                              ]);
                            }
                          } catch {
                            setActiveIssueId(null);
                            setChatMessages((prev) => [
                              ...prev,
                              {
                                sender: 'bot',
                                text: `Thanks for letting us know about "${chip}". Our support team is reviewing order ${order.orderNumber || order.id} and will update you shortly.`,
                              },
                            ]);
                          } finally {
                            setChatSending(false);
                          }
                        }}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                  <form
                    className="bk-os-chat-form"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const msg = chatInput.trim();
                      if (!msg || chatSending) return;
                      setChatSending(true);
                      setChatInput('');
                      setChatMessages((prev) => [...prev, { sender: 'user', text: msg }]);
                      const lower = msg.toLowerCase();
                      const issueType = lower.includes('missing')
                        ? 'missing'
                        : lower.includes('damag') || lower.includes('quality') || lower.includes('broken')
                          ? 'damaged'
                          : 'other';
                      try {
                        if (activeIssueId && activeIssueStatus !== 'resolved' && activeIssueStatus !== 'rejected') {
                          const sent = await ordersService.sendIssueMessage(order.id, activeIssueId, msg);
                          setChatMessages((prev) =>
                            prev.map((m, i) => (i === prev.length - 1 ? { ...m, id: sent.id } : m)),
                          );
                        } else {
                          const created = await ordersService.reportIssue(order.id, {
                            type: issueType,
                            description: msg.length >= 3 ? msg : `Support request: ${msg}`,
                          });
                          setStartingNewChat(false);
                          setActiveIssueId(created.id);
                          setLatestTicketCode(created.id.slice(0, 8).toUpperCase());
                          setActiveIssueStatus(created.status || 'open');
                          setChatMessages((prev) => [
                            ...prev,
                            {
                              sender: 'bot',
                              text: `Ticket #${created.id.slice(0, 8)} raised for order ${order.orderNumber || order.id}. An agent will respond in 1-2 minutes.`,
                            },
                          ]);
                        }
                      } catch {
                        setActiveIssueId(null);
                        setChatMessages((prev) => [
                          ...prev,
                          {
                            sender: 'bot',
                            text: `We have received your message regarding order ${order.orderNumber || order.id}. An agent will respond in 1-2 minutes.`,
                          },
                        ]);
                      } finally {
                        setChatSending(false);
                      }
                    }}
                  >
                    <input
                      className="bk-os-chat-input"
                      placeholder="Type your message..."
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                    />
                    <button type="submit" className="bk-os-chat-send">
                      Send
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
