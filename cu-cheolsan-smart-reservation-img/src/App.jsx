import React, { useState, useEffect } from 'react';
import {
  Wine, Search, CheckCircle2, Plus, Trash2, Edit3,
  Lock, Copy, Check, Download, Sparkles,
  Store, ChevronRight, ArrowLeft, ImagePlus, X
} from 'lucide-react';

const STORAGE_KEYS = {
  PRODUCTS: 'cu_cheolsan_products_v1',
  RESERVATIONS: 'cu_cheolsan_reservations_v1',
  SETTINGS: 'cu_cheolsan_settings_v1',
};

const INITIAL_SETTINGS = {
  storeName: 'CU철산중앙점 (센타유)',
  noticeTitle: '🍷 주류 특화매장 한정판·행사상품 스마트예약',
  noticeBody: '온라인 예약 후 매장 방문 수령 상품입니다. 수령 시 신분증 필수 지참 바랍니다. (광명사랑화폐 · CU PAY · 네이버페이 결제 혜택 문의 가능)',
  pickupGuide: '철산역 4번 출구 인근 명동빌딩 1층 CU철산중앙점 (24시간 수령 가능)',
  adminPin: '1234',
  contactPhone: '02-0000-0000',
};

const INITIAL_PRODUCTS = [
  {
    id: 'prod-1',
    name: '발베니 12년 더블우드 700ml',
    category: '위스키',
    imageUrl: '',
    originPrice: 129000,
    salePrice: 109000,
    stock: 6,
    maxPerPerson: 2,
    tag: '인기행사',
    description: '셰리 오크 캐스크 피니시로 부드러운 꿀과 바닐라 향이 돋보이는 싱글몰트 위스키',
    active: true,
  },
  {
    id: 'prod-2',
    name: '글렌드로낙 12년 오리지널 700ml',
    category: '위스키',
    imageUrl: '',
    originPrice: 115000,
    salePrice: 96000,
    stock: 4,
    maxPerPerson: 2,
    tag: '셰리강추',
    description: '페드로 히메네즈 및 올로로소 셰리 캐스크에서 숙성된 진한 풍미의 하이랜드 싱글몰트',
    active: true,
  },
  {
    id: 'prod-3',
    name: '이글레어 10년 버번 750ml',
    category: '한정판',
    imageUrl: '',
    originPrice: 98000,
    salePrice: 84000,
    stock: 2,
    maxPerPerson: 1,
    tag: '소량입고',
    description: '10년 숙성 싱글배럴 버번의 정석. 카라멜과 오크의 균형 잡힌 바디감',
    active: true,
  },
  {
    id: 'prod-4',
    name: '알마비바 2023 750ml',
    category: '와인',
    imageUrl: '',
    originPrice: 290000,
    salePrice: 249000,
    stock: 3,
    maxPerPerson: 2,
    tag: '프리미엄',
    description: '칠레 마이포 밸리의 아이콘 와인. 깊고 복합적인 블랙베리·삼나무 아로마',
    active: true,
  },
  {
    id: 'prod-5',
    name: '화요 53도 스페셜 에디션 750ml',
    category: '전통주',
    imageUrl: '',
    originPrice: 68000,
    salePrice: 59000,
    stock: 5,
    maxPerPerson: 3,
    tag: '선물추천',
    description: '100% 국내산 쌀 증류 원액의 깔끔하고 묵직한 목넘김',
    active: true,
  },
];

// 사진 파일을 가볍게 압축해 Data URL(base64)로 변환 (localStorage 용량 보호)
function compressImageFile(file, maxWidth = 800, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('이미지 형식을 불러올 수 없습니다.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [viewMode, setViewMode] = useState('shop'); // 'shop' | 'lookup' | 'admin'
  const [products, setProducts] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [settings, setSettings] = useState(INITIAL_SETTINGS);

  // Shop filters & modals
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    customerName: '',
    customerPhone: '',
    quantity: 1,
    pickupDate: '',
    memo: '',
    isAdultConfirmed: false,
  });
  const [bookingComplete, setBookingComplete] = useState(null);

  // Lookup state
  const [lookupName, setLookupName] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupResults, setLookupResults] = useState(null);

  // Admin state
  const [isAdminAuth, setIsAdminAuth] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [adminTab, setAdminTab] = useState('reservations'); // 'reservations' | 'products' | 'settings'
  const [statusFilter, setStatusFilter] = useState('전체');
  const [copiedId, setCopiedId] = useState(null);

  // Product edit/create modal
  const [editingProduct, setEditingProduct] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [productForm, setProductForm] = useState({
    name: '',
    category: '위스키',
    imageUrl: '',
    originPrice: '',
    salePrice: '',
    stock: '',
    maxPerPerson: 2,
    tag: '행사상품',
    description: '',
    active: true,
  });

  useEffect(() => {
    try {
      const savedProducts = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      const savedReservations = localStorage.getItem(STORAGE_KEYS.RESERVATIONS);
      const savedSettings = localStorage.getItem(STORAGE_KEYS.SETTINGS);

      if (savedProducts) {
        const parsed = JSON.parse(savedProducts);
        setProducts(parsed.map((p) => ({ imageUrl: '', ...p })));
      } else {
        setProducts(INITIAL_PRODUCTS);
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
      }

      if (savedReservations) setReservations(JSON.parse(savedReservations));
      if (savedSettings) setSettings(JSON.parse(savedSettings));
    } catch (e) {
      setProducts(INITIAL_PRODUCTS);
    }

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setBookingForm((prev) => ({
      ...prev,
      pickupDate: tomorrow.toISOString().split('T')[0],
    }));
  }, []);

  const saveProducts = (next) => {
    try {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(next));
      setProducts(next);
      return true;
    } catch (e) {
      alert('브라우저 저장 용량이 가득 찼습니다. 이미지 주소를 입력하거나 다른 상품의 사진을 줄여 주세요.');
      return false;
    }
  };

  const saveReservations = (next) => {
    setReservations(next);
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify(next));
  };

  const saveSettings = (next) => {
    setSettings(next);
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(next));
  };

  const formatPrice = (n) => Number(n || 0).toLocaleString('ko-KR') + '원';
  const calcDiscount = (origin, sale) => {
    if (!origin || origin <= sale) return 0;
    return Math.round(((origin - sale) / origin) * 100);
  };

  const normalizePhone = (p) => (p || '').replace(/[^0-9]/g, '');

  const handleOpenBooking = (product) => {
    if (product.stock <= 0) return;
    setSelectedProduct(product);
    setBookingComplete(null);
    setBookingForm((prev) => ({
      ...prev,
      quantity: 1,
      memo: '',
      isAdultConfirmed: false,
    }));
  };

  const handleSubmitBooking = (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    if (!bookingForm.customerName.trim() || normalizePhone(bookingForm.customerPhone).length < 10) {
      alert('예약자 성함과 연락처(휴대폰 번호)를 정확히 입력해 주세요.');
      return;
    }
    if (!bookingForm.isAdultConfirmed) {
      alert('만 19세 이상 성인 인증 및 신분증 지참 동의가 필요합니다.');
      return;
    }
    if (bookingForm.quantity > selectedProduct.stock) {
      alert('잔여 수량보다 많이 예약할 수 없습니다.');
      return;
    }

    const code = 'CU-' + Math.random().toString(36).substring(2, 7).toUpperCase();
    const newRes = {
      id: 'res-' + Date.now(),
      code,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      unitPrice: selectedProduct.salePrice,
      quantity: Number(bookingForm.quantity),
      totalPrice: selectedProduct.salePrice * Number(bookingForm.quantity),
      customerName: bookingForm.customerName.trim(),
      customerPhone: bookingForm.customerPhone.trim(),
      pickupDate: bookingForm.pickupDate,
      memo: bookingForm.memo.trim(),
      status: '예약접수',
      createdAt: new Date().toLocaleString('ko-KR'),
    };

    const updatedProducts = products.map((p) =>
      p.id === selectedProduct.id
        ? { ...p, stock: Math.max(0, p.stock - Number(bookingForm.quantity)) }
        : p
    );

    if (!saveProducts(updatedProducts)) return;
    saveReservations([newRes, ...reservations]);
    setBookingComplete(newRes);
  };

  const handleLookup = (e) => {
    e.preventDefault();
    const phoneDigits = normalizePhone(lookupPhone);
    const matched = reservations.filter(
      (r) =>
        r.customerName.trim() === lookupName.trim() &&
        normalizePhone(r.customerPhone) === phoneDigits
    );
    setLookupResults(matched);
  };

  const handleCancelReservation = (res) => {
    if (!window.confirm(`[${res.productName}] 예약을 취소하시겠습니까?`)) return;

    const updatedReservations = reservations.map((r) =>
      r.id === res.id ? { ...r, status: '예약취소' } : r
    );
    const updatedProducts = products.map((p) =>
      p.id === res.productId ? { ...p, stock: p.stock + res.quantity } : p
    );

    saveReservations(updatedReservations);
    saveProducts(updatedProducts);

    if (lookupResults) {
      setLookupResults(
        updatedReservations.filter(
          (r) =>
            r.customerName.trim() === lookupName.trim() &&
            normalizePhone(r.customerPhone) === normalizePhone(lookupPhone)
        )
      );
    }
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (pinInput === settings.adminPin) {
      setIsAdminAuth(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('비밀번호가 일치하지 않습니다.');
    }
  };

  const handleStatusChange = (res, nextStatus) => {
    if (res.status === nextStatus) return;

    let updatedProducts = [...products];
    if (res.status !== '예약취소' && nextStatus === '예약취소') {
      updatedProducts = products.map((p) =>
        p.id === res.productId ? { ...p, stock: p.stock + res.quantity } : p
      );
      saveProducts(updatedProducts);
    } else if (res.status === '예약취소' && nextStatus !== '예약취소') {
      updatedProducts = products.map((p) =>
        p.id === res.productId ? { ...p, stock: Math.max(0, p.stock - res.quantity) } : p
      );
      saveProducts(updatedProducts);
    }

    const updated = reservations.map((r) =>
      r.id === res.id ? { ...r, status: nextStatus } : r
    );
    saveReservations(updated);
  };

  const handleCopySms = (res) => {
    const msg = `[${settings.storeName} 스마트예약 안내]
${res.customerName}님, 예약하신 [${res.productName} / ${res.quantity}병] 상품이 매장에 입고되어 수령 가능합니다.
- 예약번호: ${res.code}
- 결제예정금액: ${formatPrice(res.totalPrice)}
- 수령장소: ${settings.pickupGuide}
※ 주류 수령 시 신분증을 꼭 지참해 주세요.`;
    navigator.clipboard.writeText(msg);
    setCopiedId(res.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openProductModal = (prod = null) => {
    if (prod) {
      setEditingProduct(prod);
      setProductForm({ imageUrl: '', ...prod });
    } else {
      setEditingProduct('new');
      setProductForm({
        name: '',
        category: '위스키',
        imageUrl: '',
        originPrice: '',
        salePrice: '',
        stock: 5,
        maxPerPerson: 2,
        tag: '행사상품',
        description: '',
        active: true,
      });
    }
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('이미지 파일(JPG, PNG, WEBP 등)만 선택해 주세요.');
      return;
    }

    setImageUploading(true);
    try {
      const compressedDataUrl = await compressImageFile(file, 800, 0.72);
      setProductForm((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
    } catch (err) {
      alert(err.message || '이미지 처리 중 오류가 발생했습니다.');
    } finally {
      setImageUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    if (!productForm.name.trim() || !productForm.salePrice) {
      alert('상품명과 행사가격을 입력해 주세요.');
      return;
    }
    const payload = {
      ...productForm,
      imageUrl: (productForm.imageUrl || '').trim(),
      originPrice: Number(productForm.originPrice || productForm.salePrice),
      salePrice: Number(productForm.salePrice),
      stock: Number(productForm.stock || 0),
      maxPerPerson: Number(productForm.maxPerPerson || 1),
    };

    const nextList =
      editingProduct === 'new'
        ? [{ ...payload, id: 'prod-' + Date.now() }, ...products]
        : products.map((p) => (p.id === editingProduct.id ? { ...payload, id: p.id } : p));

    if (saveProducts(nextList)) {
      setEditingProduct(null);
    }
  };

  const handleDeleteProduct = (id) => {
    if (!window.confirm('이 상품을 목록에서 삭제하시겠습니까?')) return;
    saveProducts(products.filter((p) => p.id !== id));
  };

  const handleExportCsv = () => {
    const headers = ['예약번호', '접수일시', '상태', '상품명', '수량', '총금액', '예약자', '연락처', '수령예정일', '요청메모'];
    const rows = reservations.map((r) => [
      r.code,
      r.createdAt,
      r.status,
      `"${r.productName}"`,
      r.quantity,
      r.totalPrice,
      r.customerName,
      r.customerPhone,
      r.pickupDate,
      `"${r.memo || ''}"`,
    ]);
    const csvContent = '﻿' + [headers.join(','), ...rows.map((e) => e.join(','))].join('
');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CU철산중앙점_스마트예약내역_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const categories = ['전체', '위스키', '와인', '전통주', '한정판'];
  const filteredProducts = products.filter((p) => {
    if (!p.active && viewMode === 'shop') return false;
    const matchCat = selectedCategory === '전체' || p.category === selectedCategory;
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const statusBadge = (status) => {
    switch (status) {
      case '예약접수':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case '입고완료':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case '수령완료':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case '예약취소':
        return 'bg-slate-100 text-slate-500 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <button
            onClick={() => setViewMode('shop')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-700 to-emerald-600 flex items-center justify-center text-white font-black text-sm shadow-sm">
              CU
            </div>
            <div>
              <div className="text-[11px] font-semibold text-purple-700 tracking-tight">
                스마트예약 행사상품 · 매장 수령
              </div>
              <div className="text-base font-extrabold text-slate-900 leading-tight">
                {settings.storeName}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode(viewMode === 'lookup' ? 'shop' : 'lookup')}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                viewMode === 'lookup'
                  ? 'bg-purple-700 text-white border-purple-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              내 예약 조회
            </button>
            <button
              onClick={() => setViewMode(viewMode === 'admin' ? 'shop' : 'admin')}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 ${
                viewMode === 'admin'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              점주 관리자
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        {/* ================= SHOP VIEW ================= */}
        {viewMode === 'shop' && (
          <div className="space-y-6">
            {/* Store Notice Banner */}
            <div className="rounded-2xl bg-gradient-to-r from-purple-900 via-purple-800 to-indigo-900 text-white p-5 shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                    <Sparkles className="w-3 h-3" /> 매장 단독 스마트예약
                  </span>
                  <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">
                    {settings.noticeTitle}
                  </h1>
                  <p className="text-xs sm:text-sm text-purple-100 leading-relaxed">
                    {settings.noticeBody}
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-purple-200">
                <span className="flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-emerald-300" />
                  {settings.pickupGuide}
                </span>
                <span className="font-semibold text-white">매장 현장 결제 · 신분증 지참</span>
              </div>
            </div>

            {/* Category & Search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                      selectedCategory === cat
                        ? 'bg-purple-700 text-white shadow-sm'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-60">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="위스키·와인 상품명 검색"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>

            {/* Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
                현재 예약 가능한 행사 상품이 없습니다.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredProducts.map((prod) => {
                  const discount = calcDiscount(prod.originPrice, prod.salePrice);
                  const isSoldOut = prod.stock <= 0;

                  return (
                    <div
                      key={prod.id}
                      className={`bg-white rounded-2xl border transition flex flex-col justify-between overflow-hidden ${
                        isSoldOut
                          ? 'border-slate-200 opacity-75'
                          : 'border-slate-200 hover:border-purple-300 hover:shadow-md'
                      }`}
                    >
                      <div>
                        {/* Product Image Box */}
                        <div className="relative h-44 w-full bg-slate-100 border-b border-slate-100 flex items-center justify-center overflow-hidden">
                          {prod.imageUrl ? (
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center text-slate-400 gap-1.5">
                              <Wine className="w-8 h-8 text-purple-300" />
                              <span className="text-[11px] font-medium text-slate-400">
                                {prod.category} 행사상품
                              </span>
                            </div>
                          )}

                          <div className="absolute top-3 left-3 flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-white/90 text-slate-700 shadow-xs">
                              {prod.category}
                            </span>
                            {prod.tag && (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-700/90 text-white shadow-xs">
                                {prod.tag}
                              </span>
                            )}
                          </div>

                          <span
                            className={`absolute top-3 right-3 text-xs font-extrabold px-2.5 py-0.5 rounded-full shadow-xs ${
                              isSoldOut
                                ? 'bg-rose-600 text-white'
                                : prod.stock <= 3
                                ? 'bg-amber-400 text-slate-900'
                                : 'bg-emerald-600 text-white'
                            }`}
                          >
                            {isSoldOut ? '예약마감 (품절)' : `잔여 ${prod.stock}병`}
                          </span>
                        </div>

                        <div className="p-5 pb-2">
                          <h3 className="text-base font-extrabold text-slate-900 mb-1">
                            {prod.name}
                          </h3>
                          <p className="text-xs text-slate-500 line-clamp-2 mb-3 leading-relaxed">
                            {prod.description}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-end justify-between gap-3">
                        <div>
                          {discount > 0 && (
                            <div className="text-xs text-slate-400 line-through">
                              {formatPrice(prod.originPrice)}
                            </div>
                          )}
                          <div className="flex items-baseline gap-1.5">
                            {discount > 0 && (
                              <span className="text-sm font-black text-rose-600">
                                {discount}%
                              </span>
                            )}
                            <span className="text-lg font-black text-slate-900">
                              {formatPrice(prod.salePrice)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            1인 최대 {prod.maxPerPerson}병 예약 가능
                          </div>
                        </div>

                        <button
                          disabled={isSoldOut}
                          onClick={() => handleOpenBooking(prod)}
                          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1 ${
                            isSoldOut
                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              : 'bg-purple-700 text-white hover:bg-purple-800 shadow-sm'
                          }`}
                        >
                          {isSoldOut ? '품절' : '예약하기'}
                          {!isSoldOut && <ChevronRight className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= LOOKUP VIEW ================= */}
        {viewMode === 'lookup' && (
          <div className="max-w-lg mx-auto space-y-5">
            <button
              onClick={() => setViewMode('shop')}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> 상품 목록으로 돌아가기
            </button>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-lg font-extrabold text-slate-900 mb-1">내 예약 내역 조회</h2>
              <p className="text-xs text-slate-500 mb-5">
                예약 시 입력하신 성함과 휴대폰 번호로 실시간 상태를 확인하실 수 있습니다.
              </p>

              <form onSubmit={handleLookup} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">예약자 성함</label>
                  <input
                    type="text"
                    required
                    value={lookupName}
                    onChange={(e) => setLookupName(e.target.value)}
                    placeholder="홍길동"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">휴대폰 번호</label>
                  <input
                    type="tel"
                    required
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                    placeholder="010-1234-5678"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-sm font-extrabold transition"
                >
                  예약 조회하기
                </button>
              </form>
            </div>

            {lookupResults !== null && (
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-slate-800 px-1">
                  조회 결과 ({lookupResults.length}건)
                </h3>
                {lookupResults.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                    일치하는 예약 내역이 없습니다. 성함과 연락처를 다시 확인해 주세요.
                  </div>
                ) : (
                  lookupResults.map((res) => (
                    <div
                      key={res.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg">
                          {res.code}
                        </span>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full border ${statusBadge(
                            res.status
                          )}`}
                        >
                          {res.status}
                        </span>
                      </div>
                      <div>
                        <div className="font-extrabold text-slate-900">{res.productName}</div>
                        <div className="text-xs text-slate-500 mt-1">
                          수량: {res.quantity}병 · 결제예정액: {formatPrice(res.totalPrice)}
                        </div>
                        <div className="text-xs text-slate-500">
                          수령 예정일: {res.pickupDate}
                        </div>
                      </div>
                      {res.status === '예약접수' && (
                        <div className="pt-2 border-t border-slate-100 flex justify-end">
                          <button
                            onClick={() => handleCancelReservation(res)}
                            className="text-xs font-bold text-rose-600 hover:text-rose-700 px-3 py-1.5 rounded-lg bg-rose-50"
                          >
                            예약 취소하기
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= ADMIN VIEW ================= */}
        {viewMode === 'admin' && (
          <div>
            {!isAdminAuth ? (
              <div className="max-w-sm mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-sm mt-6">
                <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center mb-4">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-extrabold text-slate-900 mb-1">점주 관리자 로그인</h2>
                <p className="text-xs text-slate-500 mb-4">
                  관리자 비밀번호를 입력하세요. (초기 설정: 1234)
                </p>
                <form onSubmit={handleAdminLogin} className="space-y-3">
                  <input
                    type="password"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="비밀번호 입력"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {pinError && <p className="text-xs text-rose-600 font-semibold">{pinError}</p>}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-extrabold hover:bg-slate-800"
                  >
                    로그인
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Admin Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200">
                    <div className="text-xs text-slate-500 font-semibold">전체 예약</div>
                    <div className="text-2xl font-black text-slate-900 mt-1">
                      {reservations.filter((r) => r.status !== '예약취소').length}건
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/30">
                    <div className="text-xs text-amber-800 font-semibold">예약접수 (발주/확인)</div>
                    <div className="text-2xl font-black text-amber-700 mt-1">
                      {reservations.filter((r) => r.status === '예약접수').length}건
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-purple-200 bg-purple-50/30">
                    <div className="text-xs text-purple-800 font-semibold">입고완료 (픽업대기)</div>
                    <div className="text-2xl font-black text-purple-700 mt-1">
                      {reservations.filter((r) => r.status === '입고완료').length}건
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/30">
                    <div className="text-xs text-emerald-800 font-semibold">예상 매출액</div>
                    <div className="text-lg font-black text-emerald-700 mt-1.5">
                      {formatPrice(
                        reservations
                          .filter((r) => r.status !== '예약취소')
                          .reduce((acc, cur) => acc + cur.totalPrice, 0)
                      )}
                    </div>
                  </div>
                </div>

                {/* Admin Navigation Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    {[
                      { id: 'reservations', label: '예약 명단 관리' },
                      { id: 'products', label: '행사 상품·재고 관리' },
                      { id: 'settings', label: '매장 공지·비밀번호' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setAdminTab(t.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                          adminTab === t.id
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleExportCsv}
                    className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> 엑셀(CSV) 다운로드
                  </button>
                </div>

                {/* TAB 1: RESERVATIONS */}
                {adminTab === 'reservations' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {['전체', '예약접수', '입고완료', '수령완료', '예약취소'].map((st) => (
                        <button
                          key={st}
                          onClick={() => setStatusFilter(st)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                            statusFilter === st
                              ? 'bg-purple-700 text-white'
                              : 'bg-white border border-slate-200 text-slate-600'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    {reservations.filter((r) => statusFilter === '전체' || r.status === statusFilter)
                      .length === 0 ? (
                      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
                        해당 상태의 예약 내역이 없습니다.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {reservations
                          .filter((r) => statusFilter === '전체' || r.status === statusFilter)
                          .map((res) => (
                            <div
                              key={res.id}
                              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                    {res.code}
                                  </span>
                                  <span className="text-xs text-slate-400">{res.createdAt}</span>
                                </div>
                                <span
                                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${statusBadge(
                                    res.status
                                  )}`}
                                >
                                  {res.status}
                                </span>
                              </div>

                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                  <div className="font-extrabold text-slate-900">
                                    {res.productName}{' '}
                                    <span className="text-purple-700">({res.quantity}병)</span>
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1">
                                    예약자: <strong>{res.customerName}</strong> ({res.customerPhone}) · 수령희망일: {res.pickupDate}
                                  </div>
                                  {res.memo && (
                                    <div className="text-xs text-slate-500 mt-0.5">
                                      메모: {res.memo}
                                    </div>
                                  )}
                                </div>
                                <div className="text-base font-black text-slate-900">
                                  {formatPrice(res.totalPrice)}
                                </div>
                              </div>

                              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {['예약접수', '입고완료', '수령완료', '예약취소'].map((st) => (
                                    <button
                                      key={st}
                                      onClick={() => handleStatusChange(res, st)}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                                        res.status === st
                                          ? 'bg-slate-900 text-white border-slate-900'
                                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                      }`}
                                    >
                                      {st}
                                    </button>
                                  ))}
                                </div>

                                <button
                                  onClick={() => handleCopySms(res)}
                                  className="px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold flex items-center gap-1"
                                >
                                  {copiedId === res.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" /> 복사됨!
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" /> 입고 안내문자 복사
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: PRODUCTS */}
                {adminTab === 'products' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-extrabold text-slate-800">
                        등록된 행사 상품 ({products.length}개)
                      </h3>
                      <button
                        onClick={() => openProductModal()}
                        className="px-3.5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-extrabold flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" /> 새 행사상품 등록
                      </button>
                    </div>

                    <div className="space-y-3">
                      {products.map((p) => (
                        <div
                          key={p.id}
                          className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                              {p.imageUrl ? (
                                <img
                                  src={p.imageUrl}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Wine className="w-5 h-5 text-slate-400" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100">
                                  {p.category}
                                </span>
                                <span className="font-extrabold text-slate-900">{p.name}</span>
                                {!p.active && (
                                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-700">
                                    숨김중
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 mt-1">
                                행사가: <strong>{formatPrice(p.salePrice)}</strong> (정상가{' '}
                                {formatPrice(p.originPrice)}) · 잔여재고:{' '}
                                <strong className="text-purple-700">{p.stock}병</strong> · 1인 최대{' '}
                                {p.maxPerPerson}병
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() =>
                                saveProducts(
                                  products.map((item) =>
                                    item.id === p.id ? { ...item, stock: item.stock + 1 } : item
                                  )
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-50"
                            >
                              +1재고
                            </button>
                            <button
                              onClick={() =>
                                saveProducts(
                                  products.map((item) =>
                                    item.id === p.id
                                      ? { ...item, stock: Math.max(0, item.stock - 1) }
                                      : item
                                  )
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:bg-slate-50"
                            >
                              -1재고
                            </button>
                            <button
                              onClick={() => openProductModal(p)}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id)}
                              className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 3: SETTINGS */}
                {adminTab === 'settings' && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 max-w-xl">
                    <h3 className="text-base font-extrabold text-slate-900">매장 안내 및 보안 설정</h3>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">매장명</label>
                      <input
                        type="text"
                        value={settings.storeName}
                        onChange={(e) => saveSettings({ ...settings, storeName: e.target.value })}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">상단 공지 제목</label>
                      <input
                        type="text"
                        value={settings.noticeTitle}
                        onChange={(e) => saveSettings({ ...settings, noticeTitle: e.target.value })}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        상단 공지 내용 (결제 혜택·이벤트 안내)
                      </label>
                      <textarea
                        rows={3}
                        value={settings.noticeBody}
                        onChange={(e) => saveSettings({ ...settings, noticeBody: e.target.value })}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">수령 위치 안내</label>
                      <input
                        type="text"
                        value={settings.pickupGuide}
                        onChange={(e) => saveSettings({ ...settings, pickupGuide: e.target.value })}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        점주 관리자 비밀번호
                      </label>
                      <input
                        type="text"
                        value={settings.adminPin}
                        onChange={(e) => saveSettings({ ...settings, adminPin: e.target.value })}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
                      />
                    </div>
                    <p className="text-xs text-emerald-700 font-semibold">
                      ※ 입력 즉시 자동 저장됩니다.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ================= BOOKING MODAL ================= */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            {bookingComplete ? (
              <div className="text-center py-4 space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900">스마트예약 접수 완료!</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    매장 확인 후 입고 및 수령 안내를 드립니다.
                  </p>
                </div>
                <div className="bg-slate-50 rounded-2xl p-4 text-left space-y-2 text-xs border border-slate-200">
                  <div className="flex justify-between">
                    <span className="text-slate-500">예약번호</span>
                    <span className="font-mono font-extrabold text-purple-700">
                      {bookingComplete.code}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">예약상품</span>
                    <span className="font-bold text-slate-900">
                      {bookingComplete.productName} ({bookingComplete.quantity}병)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">결제예정금액</span>
                    <span className="font-extrabold text-slate-900">
                      {formatPrice(bookingComplete.totalPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">수령예정일</span>
                    <span className="font-bold">{bookingComplete.pickupDate}</span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedProduct(null)}
                  className="w-full py-3 rounded-xl bg-purple-700 text-white text-sm font-extrabold"
                >
                  확인
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div className="flex items-center gap-3">
                    {selectedProduct.imageUrl && (
                      <img
                        src={selectedProduct.imageUrl}
                        alt={selectedProduct.name}
                        className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    )}
                    <div>
                      <span className="text-[11px] font-bold text-purple-700">스마트예약 신청</span>
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {selectedProduct.name}
                      </h3>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedProduct(null)}
                    className="text-slate-400 hover:text-slate-600 text-sm font-bold px-2 py-1"
                  >
                    ✕
                  </button>
                </div>

                <form onSubmit={handleSubmitBooking} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      예약 수량 (잔여 {selectedProduct.stock}병 / 최대 {selectedProduct.maxPerPerson}병)
                    </label>
                    <select
                      value={bookingForm.quantity}
                      onChange={(e) =>
                        setBookingForm({ ...bookingForm, quantity: Number(e.target.value) })
                      }
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-bold"
                    >
                      {Array.from(
                        { length: Math.min(selectedProduct.stock, selectedProduct.maxPerPerson) },
                        (_, i) => i + 1
                      ).map((num) => (
                        <option key={num} value={num}>
                          {num}병 ({formatPrice(selectedProduct.salePrice * num)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">예약자 성함 *</label>
                    <input
                      type="text"
                      required
                      value={bookingForm.customerName}
                      onChange={(e) =>
                        setBookingForm({ ...bookingForm, customerName: e.target.value })
                      }
                      placeholder="실명을 입력해 주세요"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      연락처 (휴대폰 번호) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={bookingForm.customerPhone}
                      onChange={(e) =>
                        setBookingForm({ ...bookingForm, customerPhone: e.target.value })
                      }
                      placeholder="010-0000-0000"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">방문 수령 예정일</label>
                    <input
                      type="date"
                      required
                      value={bookingForm.pickupDate}
                      onChange={(e) =>
                        setBookingForm({ ...bookingForm, pickupDate: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      요청사항 (선택)
                    </label>
                    <input
                      type="text"
                      value={bookingForm.memo}
                      onChange={(e) => setBookingForm({ ...bookingForm, memo: e.target.value })}
                      placeholder="예: 저녁 8시 이후 방문 예정, 선물 포장 문의 등"
                      className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <label className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bookingForm.isAdultConfirmed}
                      onChange={(e) =>
                        setBookingForm({ ...bookingForm, isAdultConfirmed: e.target.checked })
                      }
                      className="mt-0.5"
                    />
                    <span className="text-xs text-amber-900 leading-relaxed">
                      <strong>[필수]</strong> 본인은 만 19세 이상 성인이며, 매장 픽업 시 본인 확인용
                      신분증을 지참하고 현장 결제할 것에 동의합니다.
                    </span>
                  </label>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-sm font-extrabold shadow-sm"
                  >
                    {formatPrice(selectedProduct.salePrice * bookingForm.quantity)} 스마트예약 신청
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= PRODUCT EDIT MODAL ================= */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-extrabold text-slate-900 mb-4">
              {editingProduct === 'new' ? '새 행사상품 등록' : '행사상품 수정'}
            </h3>
            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">상품명 *</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              {/* Image Input (File Upload + URL) */}
              <div className="space-y-2 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">상품 이미지</label>
                  {productForm.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setProductForm({ ...productForm, imageUrl: '' })}
                      className="text-[11px] font-bold text-rose-600 hover:underline flex items-center gap-0.5"
                    >
                      <X className="w-3 h-3" /> 이미지 삭제
                    </button>
                  )}
                </div>

                {productForm.imageUrl && (
                  <div className="h-32 w-full rounded-xl overflow-hidden bg-white border border-slate-200 flex items-center justify-center">
                    <img
                      src={productForm.imageUrl}
                      alt="미리보기"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer flex items-center gap-1.5 shrink-0">
                    <ImagePlus className="w-3.5 h-3.5 text-purple-700" />
                    {imageUploading ? '압축 중...' : '사진 파일 선택'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="hidden"
                      disabled={imageUploading}
                    />
                  </label>
                  <span className="text-[11px] text-slate-500">
                    또는 아래에 이미지 주소(URL) 붙여넣기
                  </span>
                </div>

                <input
                  type="text"
                  value={productForm.imageUrl}
                  onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })}
                  placeholder="https://... 이미지 주소 (선택)"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">카테고리</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  >
                    <option value="위스키">위스키</option>
                    <option value="와인">와인</option>
                    <option value="전통주">전통주</option>
                    <option value="한정판">한정판</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">뱃지 문구</label>
                  <input
                    type="text"
                    value={productForm.tag}
                    onChange={(e) => setProductForm({ ...productForm, tag: e.target.value })}
                    placeholder="예: 소량입고"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">정상가 (원)</label>
                  <input
                    type="number"
                    value={productForm.originPrice}
                    onChange={(e) => setProductForm({ ...productForm, originPrice: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">행사가 (원) *</label>
                  <input
                    type="number"
                    required
                    value={productForm.salePrice}
                    onChange={(e) => setProductForm({ ...productForm, salePrice: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">예약 가능 수량</label>
                  <input
                    type="number"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">1인 구매제한</label>
                  <input
                    type="number"
                    value={productForm.maxPerPerson}
                    onChange={(e) =>
                      setProductForm({ ...productForm, maxPerPerson: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">상품 설명</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={productForm.active}
                  onChange={(e) => setProductForm({ ...productForm, active: e.target.checked })}
                />
                고객 페이지에 노출하기
              </label>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-purple-700 text-white text-xs font-extrabold"
                >
                  저장하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-400">
        {settings.storeName} · 스마트예약 행사상품 안내 시스템
      </footer>
    </div>
  );
}
