
import React, { useState, useRef, useEffect } from "react";
import "./Chatbot.css";

import {
  searchProducts,
  getProductDetails,
  loginCustomer,
  getMyOrders,
  cancelMyOrder
} from "../services/api";

const menu = [
  { label: "Track My Order", icon: "📦" },
  { label: "Cancel Order", icon: "❌" },
  { label: "Delivery Issues", icon: "🚚" },
  { label: "Order History", icon: "🛍️" },
  { label: "Find Products", icon: "🔍" },
  { label: "Product Details", icon: "📋" },
  { label: "Payment Issues", icon: "💳" },
  { label: "Return / Refund", icon: "🔄" },
  { label: "Account Issues", icon: "👤" },
  { label: "FAQs", icon: "❓" },
  { label: "Contact Support", icon: "🎧" },
  { label: "Other Queries", icon: "💬" }
];

const initialMessage = {
  sender: "bot",
  text: "Hello! Welcome to ShopStack. 👋 I'm ShopAssist, your personal shopping assistant. How can I help you today?",
  options: menu.map(item => item.label)
};

function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([initialMessage]);
  const [input, setInput] = useState("");
  const [step, setStep] = useState("");
  const [loading, setLoading] = useState(false);

  const [customerEmail, setCustomerEmail] = useState("");
  const [customerToken, setCustomerToken] = useState("");
  const [customerOrders, setCustomerOrders] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [customerAction, setCustomerAction] = useState("track");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [supportName, setSupportName] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [supportCategory, setSupportCategory] = useState("");

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const addBot = (text, options = []) => {
    setMessages(prev => [...prev, { sender: "bot", text, options }]);
  };

  const addUser = text => {
    setMessages(prev => [...prev, { sender: "user", text }]);
  };

  const selectOption = option => {
    if (loading) return;

    addUser(option);
    setLoading(true);

    setTimeout(async () => {
      try {
        await handleOption(option);
      } finally {
        setLoading(false);
      }
    }, 400);
  };

  const handleOption = async option => {
    const supportCategories = [
      "Order",
      "Payment",
      "Delivery",
      "Return / Refund",
      "Account",
      "Other"
    ];

    // CONTACT SUPPORT CATEGORY
    if (supportCategories.includes(option) && step === "contact-category") {
      setSupportCategory(option);
      setStep("contact-description");
      addBot("Please describe your issue in a few sentences.");
      return;
    }

    // CANCEL ORDER: SELECT ORDER
    if (step === "cancel-select-order") {
      const order = customerOrders.find(
        item =>
          item.orderNumber?.toLowerCase() === option.toLowerCase()
      );

      if (!order) {
        addBot(
          "I couldn't find that order in your account. Please select one of the listed orders.",
          customerOrders.map(item => item.orderNumber)
        );
        return;
      }

      setSelectedOrder(order);

      const eligibleStatuses = [
        "PENDING",
        "CONFIRMED",
        "PROCESSING"
      ];

      const currentStatus = order.status?.toUpperCase();

      if (!eligibleStatuses.includes(currentStatus)) {
        setStep("cancel-select-order");

        addBot(
          `Order ${order.orderNumber} cannot be cancelled because its current status is ${order.status}. Only Pending, Confirmed, or Processing orders can be cancelled.`,
          [
            ...customerOrders.map(item => item.orderNumber),
            "Back to Main Menu"
          ]
        );
        return;
      }

      setStep("cancel-confirm");

      addBot(
        `Are you sure you want to cancel this order?\n\nOrder Number: ${order.orderNumber}\nCurrent Status: ${order.status}\nTotal: ₹${order.grandTotal}`,
        [
          "Confirm Cancellation",
          "Keep Order",
          "Back to Main Menu"
        ]
      );

      return;
    }

    // CANCEL ORDER: CONFIRM CANCELLATION
    if (
      step === "cancel-confirm" &&
      option === "Confirm Cancellation"
    ) {
      if (!selectedOrder || !customerToken) {
        setStep("");

        addBot(
          "Your login session is unavailable. Please start again and log in.",
          ["Back to Main Menu"]
        );

        return;
      }

      try {
        const result = await cancelMyOrder(
          selectedOrder.orderId,
          customerToken
        );

        const updatedOrder = {
          ...selectedOrder,
          ...result,
          status: result.status || "CANCELLED"
        };

        setCustomerOrders(prev =>
          prev.map(order =>
            order.orderId === selectedOrder.orderId
              ? updatedOrder
              : order
          )
        );

        setStep("");

        addBot(
          `Your order has been cancelled successfully!\n\nOrder Number: ${selectedOrder.orderNumber}\nUpdated Status: ${updatedOrder.status}`,
          ["Back to Main Menu"]
        );

        setSelectedOrder(null);

      } catch (error) {
        setStep("");

        addBot(
          error.message ||
          "Unable to cancel your order. Please try again.",
          ["Back to Main Menu"]
        );
      }

      return;
    }

    // CUSTOMER KEEPS ORDER
    if (
      step === "cancel-confirm" &&
      option === "Keep Order"
    ) {
      setSelectedOrder(null);
      setStep("");

      addBot(
        "No problem! Your order has not been cancelled.",
        ["Back to Main Menu"]
      );

      return;
    }

    // SELECT ANOTHER ORDER
    if (option === "Choose Another Order") {
      setSelectedOrder(null);
      setStep("cancel-select-order");

      addBot(
        "Please select the order you want to cancel:",
        customerOrders.map(item => item.orderNumber)
      );

      return;
    }

    // BACK TO MAIN MENU
    if (option === "Back to Main Menu") {
      setStep("");
      setSelectedOrder(null);

      addBot(
        "Sure! How else can I help you?",
        menu.map(item => item.label)
      );

      return;
    }

    // TRACK ANOTHER ORDER
    if (option === "Track Another Order") {
      setStep("track-order-id");
      addBot("Please enter another Order Number.");
      return;
    }

    // SEARCH ANOTHER PRODUCT
    if (option === "Search Another Product") {
      setStep("search");
      addBot("What product would you like to search for?");
      return;
    }

    // FAQ QUESTIONS
    const faqQuestions = [
      "How can I track my order?",
      "How do I cancel an order?",
      "How can I request a refund?",
      "How long does delivery take?",
      "What payment methods are accepted?",
      "What should I do if payment fails?",
      "Can I change my delivery address?",
      "How can I return a product?",
      "How can I check product availability?",
      "How do I create a ShopStack account?",
      "What should I do if I forget my password?",
      "How can I contact customer support?"
    ];

    // FAQ ANSWERS
    const faqAnswers = {
      "How can I track my order?":
        "Select Track My Order, sign in with your registered ShopStack account, and enter your Order Number to view its latest available status.",

      "How do I cancel an order?":
        "Select Cancel Order and sign in to your ShopStack account. Choose an order to check its cancellation eligibility. Orders with Pending, Confirmed, or Processing status can be cancelled through the chatbot.",

      "How can I request a refund?":
        "Select Return / Refund and provide your Order ID. Refund eligibility and processing depend on the order and the applicable store policy. Refund processing is not connected yet.",

      "How long does delivery take?":
        "Delivery time depends on the seller, product availability, and delivery location. Check your order details for the latest available status.",

      "What payment methods are accepted?":
        "The payment methods available for your order are shown during checkout. Choose from the options displayed there.",

      "What should I do if payment fails?":
        "Check your payment status and bank or payment-provider confirmation. If money was deducted but the order still shows payment pending, contact customer support with your Order Number.",

      "Can I change my delivery address?":
        "Contact customer support as soon as possible. Whether an address can be changed depends on the order's processing and shipping status.",

      "How can I return a product?":
        "Select Return / Refund and share your Order ID with customer support. Return eligibility depends on the product and the applicable return policy.",

      "How can I check product availability?":
        "Select Find Products and search by product name or keyword. The chatbot will show stock information when it is available from the product listing.",

      "How do I create a ShopStack account?":
        "Open the ShopStack registration page, enter the requested details, and submit the registration form.",

      "What should I do if I forget my password?":
        "Use the Forgot Password option on the ShopStack login page, if it is available, and follow the instructions to reset your password.",

      "How can I contact customer support?":
        "Select Contact Support from the main menu to get assistance with your query."
    };

    if (faqAnswers[option]) {
      addBot(
        faqAnswers[option],
        ["Back to FAQs", "Back to Main Menu"]
      );
      return;
    }

    if (option === "Back to FAQs") {
      setStep("faq");

      addBot(
        "Please select another frequently asked question:",
        faqQuestions
      );

      return;
    }

    // MAIN MENU FLOWS
    const flows = {
      "Track My Order": [
        "login-email",
        "Please enter your registered ShopStack email address."
      ],

      "Cancel Order": [
        "login-email",
        "Please enter your registered ShopStack email address to view your orders and cancel an eligible order."
      ],

      "Delivery Issues": [
        "delivery",
        "Please enter your Order ID and describe your delivery issue."
      ],

      "Order History": [
        "login-email",
        "Please enter your registered ShopStack email address."
      ],

      "Find Products": [
        "search",
        "What product are you looking for? Enter its name or keyword."
      ],

      "Product Details": [
        "product",
        "Please enter the product name or product ID."
      ],

      "Payment Issues": [
        "payment",
        "Please enter your Order ID to check payment information."
      ],

      "Return / Refund": [
        "return",
        "Please enter your Order ID to check return information."
      ],

      "Account Issues": [
        "account",
        "Are you facing a login, registration or profile issue?"
      ],

      "FAQs": [
        "faq",
        "Here are some frequently asked questions. Select a question to know more:",
        faqQuestions
      ],

      "Contact Support": [
        "contact-category",
        "Please select the category that best describes your issue:",
        [
          "Order",
          "Payment",
          "Delivery",
          "Return / Refund",
          "Account",
          "Other"
        ]
      ],

      "Other Queries": [
        "other",
        "Please describe your issue. I'll try to guide you."
      ]
    };

    if (
      option === "Track My Order" ||
      option === "Order History" ||
      option === "Cancel Order"
    ) {
      setCustomerAction(
        option === "Track My Order"
          ? "track"
          : option === "Order History"
            ? "history"
            : "cancel"
      );

      setSelectedOrder(null);
    }

    const flow = flows[option];

    if (flow) {
      setStep(flow[0]);
      addBot(flow[1], flow[2] || []);
    } else {
      addBot(
        "Please select an option or describe your query.",
        menu.map(item => item.label)
      );
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const value = input.trim();
    const currentStep = step;

    addUser(value);
    setInput("");
    setLoading(true);

    try {
      // CONTACT SUPPORT: CUSTOMER NAME
      if (currentStep === "contact-name") {
        setSupportName(value);
        setStep("contact-email");

        addBot(
          "Thanks! Please enter your email address so the support team can contact you."
        );
      }

      // CONTACT SUPPORT: CUSTOMER EMAIL
      else if (currentStep === "contact-email") {
        const emailIsValid =
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

        if (!emailIsValid) {
          setStep("contact-email");

          addBot(
            "That email address doesn't look valid. Please enter a valid email address."
          );
        } else {
          setSupportEmail(value);
          setStep("contact-category");

          addBot(
            "Please select the category that best describes your issue:",
            [
              "Order",
              "Payment",
              "Delivery",
              "Return / Refund",
              "Account",
              "Other"
            ]
          );
        }
      }

      // CONTACT SUPPORT: ISSUE DESCRIPTION
      else if (currentStep === "contact-description") {
        if (value.length < 5) {
          setStep("contact-description");

          addBot(
            "Please provide a little more detail so we can understand your issue."
          );
        } else {
          const summary =
            `Your support request details:\n\n` +
            `Category: ${supportCategory}\n` +
            `Issue: ${value}\n\n` +
            "Thank you for sharing these details. Your request has been prepared in this chat. It has not been submitted or saved to a support system yet.";

          setStep("");
          addBot(summary, ["Back to Main Menu"]);
        }
      }

      // CUSTOMER EMAIL
      else if (currentStep === "login-email") {
        setCustomerEmail(value);
        setStep("login-password");

        addBot(
          "Please enter your ShopStack account password."
        );
      }

      // CUSTOMER LOGIN
      else if (currentStep === "login-password") {
        const login = await loginCustomer(
          customerEmail,
          value
        );

        if (!login.token) {
          throw new Error("Login token was not received.");
        }

        setCustomerToken(login.token);
        setCustomerName(login.fullName || "Customer");

        const orders = await getMyOrders(login.token);
        const orderList = Array.isArray(orders) ? orders : [];

        setCustomerOrders(orderList);

        // ORDER HISTORY
        if (customerAction === "history") {
          setStep("");

          if (!orderList.length) {
            addBot(
              "You haven't placed any orders yet.",
              ["Back to Main Menu"]
            );
          } else {
            const summary = orderList.map((order, index) =>
              `${index + 1}. Order: ${order.orderNumber}\nStatus: ${order.status}\nTotal: ₹${order.grandTotal}\nPayment: ${order.paymentStatus}`
            ).join("\n\n");

            addBot(
              `Welcome, ${login.fullName || "Customer"}!\n\nHere is your order history:\n\n${summary}`,
              ["Back to Main Menu"]
            );
          }
        }

        // CANCEL ORDER: SHOW CUSTOMER ORDERS
        else if (customerAction === "cancel") {
          if (!orderList.length) {
            setStep("");

            addBot(
              "You haven't placed any orders yet.",
              ["Back to Main Menu"]
            );
          } else {
            setStep("cancel-select-order");

            const orderSummary = orderList.map(order =>
              `Order: ${order.orderNumber}\nStatus: ${order.status}\nTotal: ₹${order.grandTotal}`
            ).join("\n\n");

            addBot(
              `Welcome, ${login.fullName || "Customer"}!\n\nYour orders:\n\n${orderSummary}\n\nSelect the order you want to cancel.`,
              orderList.map(order => order.orderNumber)
            );
          }
        }

        // TRACK ORDER
        else {
          setStep("track-order-id");

          addBot(
            `Welcome, ${login.fullName || "Customer"}! Your account is verified. Please enter your Order Number.`
          );
        }
      }

      // TRACK CUSTOMER ORDER
      else if (currentStep === "track-order-id") {
        const order = customerOrders.find(
          item =>
            item.orderNumber?.toLowerCase() === value.toLowerCase()
        );

        if (!order) {
          addBot(
            "I couldn't find that order in your account. Please check your Order Number.",
            ["Track Another Order", "Back to Main Menu"]
          );
        } else {
          const products = order.items?.map(
            item =>
              `${item.productNameSnapshot} (Qty: ${item.quantity})`
          ).join(", ") || "Not available";

          addBot(
            `📦 Order Details\n\nCustomer: ${customerName}\nOrder Number: ${order.orderNumber}\nStatus: ${order.status}\nProducts: ${products}\nTotal Amount: ₹${order.grandTotal}\nPayment Status: ${order.paymentStatus}\nOrder Date: ${order.placedAt || "Not available"}`,
            ["Track Another Order", "Back to Main Menu"]
          );
        }
      }

      // PRODUCT SEARCH AND PRODUCT DETAILS
      else if (
        currentStep === "search" ||
        currentStep === "product"
      ) {
        let productList = [];

        if (
          currentStep === "product" &&
          /^\d+$/.test(value)
        ) {
          const product = await getProductDetails(value);
          productList = product ? [product] : [];
        } else {
          const products = await searchProducts(value);

          productList = Array.isArray(products)
            ? products
            : products?.content ||
              products?.products ||
              products?.data ||
              [];
        }

        if (!productList.length) {
          addBot(
            currentStep === "product"
              ? `Sorry, I couldn't find product details for "${value}". Check the product name or ID and try again.`
              : `Sorry, no products were found for "${value}".`,
            ["Search Another Product", "Back to Main Menu"]
          );
        } else {
          const results = productList
            .slice(0, currentStep === "product" ? 1 : 5)
            .map((p, index) => {
              const variants = (p.variants || []).filter(
                variant =>
                  variant.isActive !== false &&
                  variant.active !== false
              );

              const prices = variants
                .map(variant => Number(variant.price))
                .filter(
                  price =>
                    Number.isFinite(price) && price > 0
                );

              return {
                id:
                  p.productId ||
                  p.id ||
                  `${p.name || "product"}-${index}`,

                name: p.name || "Unnamed Product",

                description:
                  p.description || "No description available",

                category:
                  p.category?.name ||
                  p.categoryName ||
                  "Not specified",

                brand:
                  p.brand?.name ||
                  p.brandName ||
                  "Not specified",

                vendor:
                  p.vendor?.businessName ||
                  p.vendorBusinessName ||
                  "Not specified",

                price: prices.length
                  ? `₹${Math.min(...prices).toFixed(2)}`
                  : "Price unavailable",

                stock: variants.reduce(
                  (total, variant) =>
                    total +
                    (Number(variant.availableStock) || 0),
                  0
                ),

                hasStockInfo: variants.some(
                  variant =>
                    variant.availableStock !== undefined &&
                    variant.availableStock !== null
                ),

                variants: variants.map(variant => ({
                  sku: variant.sku || "Not available",

                  name:
                    variant.variantName ||
                    variant.variant_name ||
                    "Standard",

                  price: Number.isFinite(
                    Number(variant.price)
                  )
                    ? `₹${Number(variant.price).toFixed(2)}`
                    : "Price unavailable",

                  stock:
                    variant.availableStock !== undefined &&
                    variant.availableStock !== null
                      ? Number(variant.availableStock)
                      : null
                }))
              };
            });

          setMessages(prev => [
            ...prev,
            {
              sender: "bot",

              text:
                currentStep === "product"
                  ? "Here are the product details:"
                  : "Here are the matching products:",

              products: results,

              showProductDetails: currentStep === "product",

              options: [
                "Search Another Product",
                "Back to Main Menu"
              ]
            }
          ]);
        }
      }

      // OTHER SUPPORT OPTIONS
      else if (
        ["delivery", "payment", "return"].includes(currentStep)
      ) {
        addBot(
          `Thank you. Your Order ID is ${value}. This support feature is not connected to its backend API yet.`,
          ["Back to Main Menu"]
        );
      }

      // ACCOUNT ISSUES
      else if (currentStep === "account") {
        addBot(
          "For account assistance, please check your login credentials or contact ShopStack support.",
          ["Back to Main Menu"]
        );
      }

      // OTHER QUERIES
      else {
        addBot(
          "Thank you for sharing your query. Please choose a support category or contact our support team.",
          ["Back to Main Menu"]
        );
      }

    } catch (error) {
      console.error("ShopAssist error:", error);

      if (currentStep === "login-password") {
        setStep("login-password");

        addBot(
          error.message ||
          "Login or order retrieval failed. Please check your credentials and try again.",
          ["Back to Main Menu"]
        );
      } else {
        addBot(
          error.message ||
          "Unable to process your request. Please try again.",
          ["Back to Main Menu"]
        );
      }

    } finally {
      setLoading(false);
    }
  };

  // RESET CHAT
  const resetChat = () => {
    setMessages([initialMessage]);
    setStep("");
    setInput("");

    setCustomerEmail("");
    setCustomerToken("");
    setCustomerOrders([]);
    setCustomerName("");
    setCustomerAction("track");
    setSelectedOrder(null);

    setSupportName("");
    setSupportEmail("");
    setSupportCategory("");
  };

  return (
    <>
      {!open && (
        <button
          className="chat-launcher"
          onClick={() => setOpen(true)}
        >
          <span>💬</span>
          <span>Chat Now</span>
        </button>
      )}

      {open && (
        <div className="chat-window">

          <div className="chat-header">
            <div className="brand-icon">🤖</div>

            <div className="brand-info">
              <h3>ShopAssist</h3>
              <span><i /> Online · Customer Support</span>
            </div>

            <button
              className="header-btn"
              onClick={resetChat}
              title="Restart chat"
            >
              🏠
            </button>

            <button
              className="header-btn"
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="chat-body">
            <div className="date-label">TODAY</div>

            {messages.map((msg, index) => (
              <div
                key={index}
                className={`message-row ${msg.sender}`}
              >
                {msg.sender === "bot" && (
                  <div className="avatar">🤖</div>
                )}

                <div className="message-content">

                  <div className="message-bubble">
                    {msg.text}
                  </div>

                  {/* PRODUCT RESULTS */}
                  {msg.products?.length > 0 && (
                    <div className="product-results">
                      {msg.products.map(product => (
                        <div
                          className="product-result-card"
                          key={product.id}
                        >
                          <div className="product-result-name">
                            {product.name}
                          </div>

                          <div className="product-result-description">
                            {product.description}
                          </div>

                          <div className="product-result-meta">
                            <span>
                              Category: {product.category}
                            </span>

                            <strong>{product.price}</strong>
                          </div>

                          <div
                            className={`product-stock ${
                              product.hasStockInfo &&
                              product.stock > 0
                                ? "in-stock"
                                : "out-of-stock"
                            }`}
                          >
                            {product.hasStockInfo
                              ? product.stock > 0
                                ? `In Stock · ${product.stock} units available`
                                : "Out of Stock"
                              : "Stock information unavailable"}
                          </div>

                          {/* PRODUCT DETAILS */}
                          {msg.showProductDetails && (
                            <div className="product-extra-details">

                              <div>
                                <strong>Product ID:</strong>{" "}
                                {product.id}
                              </div>

                              <div>
                                <strong>Brand:</strong>{" "}
                                {product.brand}
                              </div>

                              <div>
                                <strong>Seller:</strong>{" "}
                                {product.vendor}
                              </div>

                              {product.variants?.length > 0 && (
                                <div className="product-variant-list">
                                  <strong>
                                    Available variants
                                  </strong>

                                  {product.variants.map(
                                    (variant, variantIndex) => (
                                      <div
                                        className="product-variant-row"
                                        key={`${variant.sku}-${variantIndex}`}
                                      >
                                        <span>
                                          {variant.name} · SKU:{" "}
                                          {variant.sku}
                                        </span>

                                        <span>
                                          {variant.price}

                                          {variant.stock !== null
                                            ? ` · Stock: ${variant.stock}`
                                            : ""}
                                        </span>
                                      </div>
                                    )
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* QUICK OPTIONS */}
                  {msg.options?.length > 0 && (
                    <div
                      className={
                        index === 0
                          ? "menu-grid"
                          : "quick-options"
                      }
                    >
                      {msg.options.map((option, i) => {
                        const item = menu.find(
                          m => m.label === option
                        );

                        return (
                          <button
                            key={i}
                            className="option-btn"
                            disabled={loading}
                            onClick={() => selectOption(option)}
                          >
                            {index === 0 && item && (
                              <span>{item.icon} </span>
                            )}

                            <span>{option}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                </div>
              </div>
            ))}

            {/* TYPING INDICATOR */}
            {loading && (
              <div className="typing">
                <span />
                <span />
                <span />
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* CHAT FOOTER */}
          <div className="chat-footer">

            {step && (
              <button
                className="back-btn"
                onClick={() => {
                  if (step === "faq") {
                    addBot(
                      "Please select a frequently asked question:",
                      [
                        "How can I track my order?",
                        "How do I cancel an order?",
                        "How can I request a refund?",
                        "How long does delivery take?",
                        "What payment methods are accepted?",
                        "What should I do if payment fails?",
                        "Can I change my delivery address?",
                        "How can I return a product?",
                        "How can I check product availability?",
                        "How do I create a ShopStack account?",
                        "What should I do if I forget my password?",
                        "How can I contact customer support?"
                      ]
                    );
                  } else {
                    setStep("");
                    setSelectedOrder(null);

                    addBot(
                      "Choose another support option:",
                      menu.map(m => m.label)
                    );
                  }
                }}
              >
                ‹ {step === "faq" ? "FAQs" : "Main Menu"}
              </button>
            )}

            <form
              onSubmit={e => {
                e.preventDefault();
                sendMessage();
              }}
            >
              <input
                type={
                  step === "login-password"
                    ? "password"
                    : "text"
                }
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={
                  step === "login-email"
                    ? "Enter your email..."
                    : step === "login-password"
                      ? "Enter your password..."
                      : "Type your message..."
                }
                autoComplete={
                  step === "login-password"
                    ? "current-password"
                    : "off"
                }
              />

              <button
                type="submit"
                disabled={!input.trim() || loading}
              >
                ➤
              </button>
            </form>

            <p>Powered by ShopStack · ShopAssist</p>
          </div>
        </div>
      )}
    </>
  );
}

export default Chatbot;
