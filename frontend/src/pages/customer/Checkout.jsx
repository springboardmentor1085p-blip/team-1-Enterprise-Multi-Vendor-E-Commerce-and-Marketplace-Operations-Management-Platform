
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { useCart } from "../../context/CartContext";
import { orderApi, paymentApi, addressApi, couponApi } from "../../api/api";
import "./Checkout.css";

const UPI_ID = "yourname@okaxis";
const UPI_NAME = "SHOPSTACK";

const PAYMENT_PROVIDER_MAP = {
  cod: "CASH_ON_DELIVERY",
  upi: "RAZORPAY",
  qr: "RAZORPAY",
  card: "RAZORPAY",
  netbanking: "RAZORPAY",
};

const PAYMENT_LABEL_MAP = {
  cod: "Cash on Delivery",
  upi: "UPI",
  qr: "UPI QR Code",
  card: "Credit / Debit Card",
  netbanking: "Net Banking",
};

export default function Checkout() {
  const { cart, subtotal, clearCart } = useCart();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [placedOrderNumber, setPlacedOrderNumber] = useState("");

  // fetch saved addresses & active coupons on mount
  useEffect(() => {
    (async () => {
      try {
        const data = await addressApi.getMyAddresses();
        setAddresses(data || []);
        if (data && data.length) setSelectedAddressId(data[0].addressId);
      } catch (e) {
        console.error("Failed to load addresses", e);
      }
      try {
        const coupons = await couponApi.getActiveCoupons();
        setAvailableCoupons(coupons || []);
      } catch {
        // coupons optional
      }
    })();
  }, []);


  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    city: "",
    pincode: ""
  });

  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [showQR, setShowQR] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [bank, setBank] = useState("");
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const [card, setCard] = useState({
    holder: "",
    number: "",
    expiry: "",
    cvv: ""
  });

  const discount = appliedCoupon?.discountAmount ? Number(appliedCoupon.discountAmount) : 0;
  const shipping = subtotal >= 500 || subtotal === 0 ? 0 : 50;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const tax = Number((discountedSubtotal * 0.05).toFixed(2));
  const total = Number((discountedSubtotal + tax + shipping).toFixed(2));

  async function handleApplyCoupon(codeOverride) {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!code) {
      setCouponError("Please enter a coupon code.");
      return;
    }
    setCouponError("");
    setCouponMessage("");
    setApplyingCoupon(true);
    try {
      const res = await couponApi.validateCoupon(code, subtotal);
      if (res?.valid) {
        setAppliedCoupon(res);
        setCouponInput(res.code || code);
        setCouponMessage(res.message || `Coupon ${code} applied!`);
      } else {
        setAppliedCoupon(null);
        setCouponError(res?.message || "Invalid coupon code.");
      }
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message || "Could not validate coupon.");
    } finally {
      setApplyingCoupon(false);
    }
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage("");
    setCouponError("");
  }

  const upiLink =
    `upi://pay?pa=${encodeURIComponent(UPI_ID)}` +
    `&pn=${encodeURIComponent(UPI_NAME)}` +
    `&am=${total.toFixed(2)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent("SHOPSTACK Order Payment")}`;

  function update(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  function selectPayment(method) {
    setPaymentMethod(method);
    setShowQR(false);
  }

  function updateCard(e) {
    const { name, value } = e.target;

    if (name === "number") {
      setCard({
        ...card,
        number: value.replace(/\D/g, "").slice(0, 16)
      });
      return;
    }

    if (name === "cvv") {
      setCard({
        ...card,
        cvv: value.replace(/\D/g, "").slice(0, 4)
      });
      return;
    }

    setCard({
      ...card,
      [name]: value
    });
  }

  async function placeOrder(e) {
    e.preventDefault();
    if (!cart.length) return;
    setApiError("");

    if (paymentMethod === "qr" && !showQR) {
      setShowQR(true);
      return;
    }

    if (paymentMethod === "card") {
      if (
        !card.holder.trim() ||
        card.number.length !== 16 ||
        !/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry) ||
        !/^\d{3,4}$/.test(card.cvv)
      ) {
        alert("Please enter valid demo card details.");
        return;
      }
    }

    if (paymentMethod === "netbanking" && !bank) {
      alert("Please select your bank.");
      return;
    }

    // ── Call the backend ──────────────────────────────────────
    setLoading(true);
    try {
      let addressId = selectedAddressId;
      if (!addressId) {
        const createdAddr = await addressApi.createAddress({
          recipientName: form.name,
          phone: form.phone,
          addressLine: form.address,
          city: form.city,
          region: form.city,
          postalCode: form.pincode,
          countryCode: "IN",
          isDefault: true,
        });
        addressId = createdAddr?.addressId || createdAddr?.id;
      }

      const provider = PAYMENT_PROVIDER_MAP[paymentMethod] || "MOCK_GATEWAY";

      // 1. Place the order – backend validates coupon & computes authoritative grandTotal
      const orderPayload = {
        shippingAddressId: addressId,
        paymentProvider: provider,
        ...(appliedCoupon?.code ? { couponCode: appliedCoupon.code } : {}),
      };

      const orderResponse = await orderApi.placeOrder(orderPayload);
      const orderId = orderResponse?.orderId || orderResponse?.id;
      const orderTotal = orderResponse?.grandTotal ?? total;
      setPlacedOrderNumber(orderResponse?.orderNumber || "");

      // 2. Process payment with matching PaymentRequestDto fields
      if (orderId) {
        const idempotencyKey =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `pay-${orderId}-${Date.now()}`;
        await paymentApi.processPayment({
          orderId,
          provider,
          providerReference:
            paymentMethod === "netbanking" && bank
              ? `NB-${bank}`
              : `${paymentMethod.toUpperCase()}-${orderId}`,
          amount: orderTotal,
          currency: "INR",
          sandboxOutcome: "SUCCESS",
          idempotencyKey,
        });
      }

      // 3. Clear the cart and show success
      clearCart();
      setPlaced(true);
    } catch (err) {
      setApiError(
        err.message || "Could not place order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (placed) {
    return (
      <main className="page-wrap success-page">
        <div className="success-icon">✓</div>
        <h1>Order placed successfully!</h1>
        <p>
          Thank you for shopping with SHOPSTACK.
          {placedOrderNumber ? ` Order #${placedOrderNumber}.` : ""}{" "}
          Payment method: {PAYMENT_LABEL_MAP[paymentMethod] || "Cash on Delivery"}.
        </p>
        <Link className="hero-btn" to="/my-orders">
          View my orders
        </Link>
      </main>
    );
  }

  if (!cart.length) {
    return (
      <main className="page-wrap empty-cart">
        <h1>Your cart is empty</h1>
        <Link className="hero-btn" to="/">
          Shop now
        </Link>
      </main>
    );
  }

  return (
    <main className="page-wrap">

      <div className="page-title">
        <span className="eyebrow">ALMOST THERE</span>
        <h1>Checkout</h1>
      </div>

      <div className="checkout-layout">

        <form className="checkout-form" onSubmit={placeOrder}>

          <h2>Delivery details</h2>

          <label>
            Full name
            <input
              name="name"
              value={form.name}
              onChange={update}
              required
              placeholder="Enter your full name"
            />
          </label>

          <label>
            Phone number
            <input
              name="phone"
              value={form.phone}
              onChange={update}
              required
              pattern="[0-9]{10}"
              placeholder="10-digit mobile number"
            />
          </label>

          <label>
            Address
            <textarea
              name="address"
              value={form.address}
              onChange={update}
              required
              placeholder="House / street / area"
            />
          </label>

          <div className="form-row">
            <label>
              City
              <input
                name="city"
                value={form.city}
                onChange={update}
                required
              />
            </label>

            <label>
              PIN code
              <input
                name="pincode"
                value={form.pincode}
                onChange={update}
                required
                pattern="[0-9]{6}"
              />
            </label>
          </div>

          {/* PAYMENT METHODS */}

          <div className="payment-section">

            <h2>Payment method</h2>

            <p className="payment-subtitle">
              Select your preferred payment method.
            </p>

            <div className="payment-options">

              <label className={`payment-option ${
                paymentMethod === "cod" ? "selected" : ""
              }`}>
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "cod"}
                  onChange={() => selectPayment("cod")}
                />
                <span className="payment-icon">💵</span>
                <span className="payment-info">
                  <strong>Cash on Delivery</strong>
                  <small>Pay when your order arrives</small>
                </span>
              </label>

              <label className={`payment-option ${
                paymentMethod === "upi" ? "selected" : ""
              }`}>
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "upi"}
                  onChange={() => selectPayment("upi")}
                />
                <span className="payment-icon">📱</span>
                <span className="payment-info">
                  <strong>UPI Payment</strong>
                  <small>Google Pay, PhonePe, Paytm, BHIM</small>
                </span>
              </label>

              <label className={`payment-option ${
                paymentMethod === "qr" ? "selected" : ""
              }`}>
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "qr"}
                  onChange={() => selectPayment("qr")}
                />
                <span className="payment-icon">▦</span>
                <span className="payment-info">
                  <strong>Scan & Pay QR Code</strong>
                  <small>Scan using any UPI application</small>
                </span>
              </label>

              <label className={`payment-option ${
                paymentMethod === "card" ? "selected" : ""
              }`}>
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "card"}
                  onChange={() => selectPayment("card")}
                />
                <span className="payment-icon">💳</span>
                <span className="payment-info">
                  <strong>Credit / Debit Card</strong>
                  <small>Visa, Mastercard, RuPay</small>
                </span>
              </label>

              <label className={`payment-option ${
                paymentMethod === "netbanking" ? "selected" : ""
              }`}>
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === "netbanking"}
                  onChange={() => selectPayment("netbanking")}
                />
                <span className="payment-icon">🏦</span>
                <span className="payment-info">
                  <strong>Net Banking</strong>
                  <small>Pay using your bank account</small>
                </span>
              </label>

            </div>

            {/* UPI QR */}

        {paymentMethod === "qr" && showQR && (
              <div className="qr-payment">

                <h3>Scan QR Code to Pay</h3>

                <p>
                  Scan using Google Pay, PhonePe or Paytm.
                </p>

                <div className="qr-image">
                  <QRCodeSVG
                    value={upiLink}
                    size={210}
                    level="H"
                    includeMargin={true}
                  />
                </div>

                <h3>₹{total.toLocaleString("en-IN")}</h3>

                <p className="upi-id">
                  UPI ID: {UPI_ID}
                </p>

                <a href={upiLink} className="upi-pay-btn">
                  Open UPI App
                </a>

                <p className="qr-warning">
                  Demo QR only. Payment is not automatically verified.
                </p>

              </div>
            )}

            {/* UPI DETAILS */}

            {paymentMethod === "upi" && (
              <div className="payment-notice">
                <h3>UPI Payment</h3>
                <p>
                  Continue to open your supported UPI application.
                </p>
                <p>UPI ID: {UPI_ID}</p>
              </div>
            )}

            {/* CARD FORM */}

            {paymentMethod === "card" && (
              <div className="card-payment">

                <h3>Card details</h3>

               

                <label>
                  Cardholder name
                  <input
                    name="holder"
                    value={card.holder}
                    onChange={updateCard}
                    placeholder="Name on card"
                    autoComplete="off"
                    required
                  />
                </label>

                <label>
                  Card number
                  <input
                    name="number"
                    value={card.number}
                    onChange={updateCard}
                    placeholder="1234 5678 9012 3456"
                    inputMode="numeric"
                    autoComplete="off"
                    required
                  />
                </label>

                <div className="form-row">

                  <label>
                    Expiry date
                    <input
                      name="expiry"
                      value={card.expiry}
                      onChange={updateCard}
                      placeholder="MM/YY"
                      maxLength={5}
                      autoComplete="off"
                      required
                    />
                  </label>

                  <label>
                    CVV
                    <input
                      name="cvv"
                      value={card.cvv}
                      onChange={updateCard}
                      placeholder="123"
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      required
                    />
                  </label>

                </div>

              </div>
            )}

            {/* NET BANKING */}

            {paymentMethod === "netbanking" && (
              <div className="bank-payment">

                <h3>Select your bank</h3>

                <label>
                  Choose bank

                  <select
                    value={bank}
                    onChange={(e) => setBank(e.target.value)}
                    required
                  >
                    <option value="">Select your bank</option>
                    <option value="State Bank of India">State Bank of India</option>
                    <option value="HDFC Bank">HDFC Bank</option>
                    <option value="ICICI Bank">ICICI Bank</option>
                    <option value="Axis Bank">Axis Bank</option>
                    <option value="Punjab National Bank">Punjab National Bank</option>
                    <option value="Bank of Baroda">Bank of Baroda</option>
                    <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                    <option value="Canara Bank">Canara Bank</option>
                    <option value="Union Bank of India">Union Bank of India</option>
                    <option value="Indian Bank">Indian Bank</option>
                  </select>
                </label>


              </div>
            )}

            {paymentMethod === "cod" && (
              <div className="cod-notice">
                ✓ Pay when your order is delivered.
              </div>
            )}

          </div>

          {/* COUPON SECTION */}
          <div className="coupon-section" style={{ marginTop: "1rem", marginBottom: "1rem" }}>
            <h2>Promo / Coupon Code</h2>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter coupon code (e.g. WELCOME10)"
                disabled={Boolean(appliedCoupon)}
                style={{ flex: 1 }}
              />
              {appliedCoupon ? (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleRemoveCoupon}
                >
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => handleApplyCoupon()}
                  disabled={applyingCoupon}
                >
                  {applyingCoupon ? "Applying…" : "Apply"}
                </button>
              )}
            </div>
            {couponMessage && (
              <p style={{ color: "green", fontSize: "0.9rem", marginTop: "0.4rem" }}>{couponMessage}</p>
            )}
            {couponError && (
              <p style={{ color: "red", fontSize: "0.9rem", marginTop: "0.4rem" }}>{couponError}</p>
            )}
            {availableCoupons.length > 0 && !appliedCoupon && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.5rem" }}>
                {availableCoupons.map((c) => (
                  <button
                    key={c.couponId || c.code}
                    type="button"
                    onClick={() => handleApplyCoupon(c.code)}
                    style={{
                      fontSize: "0.8rem",
                      padding: "0.25rem 0.6rem",
                      border: "1px dashed #6366f1",
                      borderRadius: "4px",
                      background: "transparent",
                      cursor: "pointer",
                    }}
                    title={c.description || c.code}
                  >
                    {c.code}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* PAYMENT BUTTON */}

          <button
            className="btn-buy checkout-btn"
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Placing order…"
              : paymentMethod === "cod"
              ? `Place order · ₹${total.toLocaleString("en-IN")}`
              : paymentMethod === "qr"
              ? showQR
                ? `Confirm QR Payment & Place Order · ₹${total.toLocaleString("en-IN")}`
                : "Generate Payment QR"
              : paymentMethod === "upi"
              ? `Pay with UPI · ₹${total.toLocaleString("en-IN")}`
              : paymentMethod === "card"
              ? `Pay with Card · ₹${total.toLocaleString("en-IN")}`
              : `Pay via Net Banking · ₹${total.toLocaleString("en-IN")}`}
          </button>

          {apiError && (
            <p style={{ color: "red", marginTop: "0.5rem" }}>{apiError}</p>
          )}

         

        </form>

        {/* ORDER SUMMARY */}

        <aside className="summary">

          <h2>Your order</h2>

          {cart.map((i) => (
            <div key={i.id}>
              <span>{i.name} × {i.quantity}</span>
              <b>
                ₹{(i.price * i.quantity).toLocaleString("en-IN")}
              </b>
            </div>
          ))}

          <hr />

          {discount > 0 && (
            <div style={{ color: "green" }}>
              <span>Coupon ({appliedCoupon?.code})</span>
              <b>-₹{discount.toLocaleString("en-IN")}</b>
            </div>
          )}

          <div>
            <span>Tax (5%)</span>
            <b>₹{tax.toLocaleString("en-IN")}</b>
          </div>

          <div>
            <span>Shipping</span>
            <b>{shipping ? `₹${shipping}` : "FREE"}</b>
          </div>

          <div className="total">
            <span>Total</span>
            <b>₹{total.toLocaleString("en-IN")}</b>
          </div>

          <div className="summary-payment">
            Payment: {
              {
                cod: "Cash on Delivery",
                upi: "UPI",
                qr: "UPI QR Code",
                card: "Credit / Debit Card",
                netbanking: "Net Banking"
              }[paymentMethod]
            }
          </div>

        </aside>

      </div>

    </main>
  );
}
