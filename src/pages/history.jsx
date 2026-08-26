import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import {
  Search,
  Copy,
  Check,
  Inbox,
  Loader2,
  RefreshCcw,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Layout } from "../components/Layout";

const TYPE_STYLES = {
  QR_CODE: "text-red-600 border-red-300 bg-red-50",
  EAN_13: "text-blue-600 border-blue-300 bg-blue-50",
  EAN_8: "text-blue-600 border-blue-300 bg-blue-50",
  JAN_CODE: "text-blue-600 border-blue-300 bg-blue-50",
  UPC_A: "text-violet-600 border-violet-300 bg-violet-50",
  CODE_39: "text-amber-600 border-amber-300 bg-amber-50",
  CODE_128: "text-amber-600 border-amber-300 bg-amber-50",
  CODABAR: "text-amber-600 border-amber-300 bg-amber-50",
  DATA_MATRIX: "text-emerald-600 border-emerald-300 bg-emerald-50",
};

const DEFAULT_STYLE = "text-stone-600 border-stone-300 bg-stone-50";
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const History = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [deletingId, setDeletingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const getData = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/history`,
      );
      setData(response.data.data || []);
    } catch (err) {
      console.error(err);
      setError("Gagal memuat data history. Cek koneksi/server.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (item) => {
    const confirm = await Swal.fire({
      title: "Delete Data?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#94a3b8",
      reverseButtons: true,
    });

    if (!confirm.isConfirmed) return;

    setDeletingId(item.id);
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/history/${item.id}`);
      setData((prev) => prev.filter((d) => d.id !== item.id));

      Swal.fire({
        title: "Succes",
        text: "Data Successfully deleted.",
        icon: "success",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: "Error",
        text: "Error Please try again.",
        icon: "error",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.value);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1200);
    } catch {
      window.prompt("Copy manual (Ctrl+C):", item.value);
    }
  };
  useEffect(() => {
    getData();
  }, []);

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((item) =>
      [item.pic, item.format, item.value]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(q)),
    );
  }, [data, query]);

  const sortedData = useMemo(
    () =>
      [...filteredData].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at),
      ),
    [filteredData],
  );

  // reset ke halaman 1 tiap kali search/pageSize berubah
  useEffect(() => {
    setPage(1);
  }, [query, pageSize]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, currentPage, pageSize]);

  const rangeStart =
    sortedData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, sortedData.length);

  // nomor halaman yang ditampilkan (maks 5, dengan "..." kalau kepanjangan)
  const pageNumbers = useMemo(() => {
    const delta = 1;
    const pages = [];
    const left = Math.max(2, currentPage - delta);
    const right = Math.min(totalPages - 1, currentPage + delta);

    pages.push(1);
    if (left > 2) pages.push("...");
    for (let i = left; i <= right; i++) pages.push(i);
    if (right < totalPages - 1) pages.push("...");
    if (totalPages > 1) pages.push(totalPages);

    return pages;
  }, [currentPage, totalPages]);

  return (
    <Layout>
      <div className="min-h-screen w-full bg-white">
        <div className="max-w-5xl mx-auto p-3 sm:p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4 sm:mb-6 gap-3">
            <div className="text-stone-600">
              <p className="font-scan-mono text-[9px] sm:text-[10px] tracking-[0.2em] sm:tracking-[0.25em] uppercase mb-1">
                IK Engineering // History Scan
              </p>
              <h1 className="font-scan-display text-xl sm:text-2xl md:text-3xl font-semibold uppercase tracking-tight text-stone-800">
                History Scan
              </h1>
            </div>

            <button
              onClick={getData}
              disabled={loading}
              className="flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-2 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 hover:border-cyan-300 hover:text-cyan-600 transition-colors disabled:opacity-40 shrink-0"
            >
              <RefreshCcw size={14} className={loading ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>

          {/* Search + page size */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-4">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search PIC, format, atau value..."
                className="w-full bg-white border border-stone-200 text-sm rounded-lg pl-9 pr-3 py-2.5 text-stone-700 placeholder:text-stone-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 focus-visible:border-cyan-400"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="bg-white border border-stone-200 text-sm rounded-lg pr-6 py-2.5 text-stone-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} / page
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="mb-4 border-l-2 border-red-400 bg-red-50 text-red-600 text-sm rounded-r-lg px-3 py-2">
              {error}
            </div>
          )}

          {/* ===== Loading state ===== */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 text-stone-400">
              <Loader2 size={26} className="animate-spin mb-3" />
              <p className="text-sm font-scan-mono">Memuat data history...</p>
            </div>
          )}

          {/* ===== Empty state ===== */}
          {!loading && sortedData.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center border border-dashed border-stone-200 rounded-2xl p-10 sm:p-16 text-stone-400">
              <Inbox size={30} className="mb-3" />
              <p className="text-sm font-scan-mono">
                {data.length === 0 ? "History Empty" : "No matching results"}
              </p>
            </div>
          )}

          {/* ===== Desktop: table ===== */}
          {!loading && sortedData.length > 0 && (
            <>
              <div className="hidden md:block overflow-hidden rounded-xl border border-stone-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-stone-50 border-b border-stone-200 text-left text-stone-500 text-xs uppercase tracking-wider font-scan-mono">
                      <th className="px-4 py-3 font-medium">No</th>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">PIC</th>
                      <th className="px-4 py-3 font-medium">Format</th>
                      <th className="px-4 py-3 font-medium">Value</th>
                      <th className="px-4 py-3 font-medium text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {paginatedData.map((item, index) => (
                      <tr
                        key={item.id}
                        className="hover:bg-stone-50/80 transition-colors"
                      >
                        <td className="px-4 py-3 text-stone-500 whitespace-nowrap font-scan-mono text-xs">
                          {(currentPage - 1) * pageSize + index + 1}
                        </td>
                        <td className="px-4 py-3 text-stone-500 whitespace-nowrap font-scan-mono text-xs">
                          {formatDate(item.created_at)}
                        </td>
                        <td className="px-4 py-3 text-stone-700 font-medium whitespace-nowrap">
                          {item.pic || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded border text-[11px] font-scan-mono font-semibold ${
                              TYPE_STYLES[item.format] || DEFAULT_STYLE
                            }`}
                          >
                            {item.format}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 max-w-md">
                            <span className="truncate font-scan-mono text-stone-600">
                              {item.value}
                            </span>
                            <button
                              onClick={() => handleCopy(item)}
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-md border shrink-0 transition-colors ${
                                copiedId === item.id
                                  ? "border-emerald-300 bg-emerald-50 text-emerald-600"
                                  : "border-stone-200 bg-white text-stone-400 hover:text-cyan-600 hover:border-cyan-300 hover:bg-cyan-50"
                              }`}
                              title="Copy value"
                            >
                              {copiedId === item.id ? (
                                <Check size={13} />
                              ) : (
                                <Copy size={13} />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => handleDelete(item)}
                            disabled={deletingId === item.id}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-red-200 text-red-400 hover:text-red-600 hover:border-red-300 hover:bg-red-50 transition-colors disabled:opacity-40"
                            title="delete"
                          >
                            {deletingId === item.id ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Trash2 size={13} />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* ===== Mobile: card list ===== */}
              <div className="md:hidden space-y-2.5">
                {paginatedData.map((item) => (
                  <div
                    key={item.id}
                    className="border border-stone-200 rounded-xl p-3"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`inline-block px-2 py-0.5 rounded border text-[10px] font-scan-mono font-semibold ${
                          TYPE_STYLES[item.format] || DEFAULT_STYLE
                        }`}
                      >
                        {item.format}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-stone-400 font-scan-mono">
                          {formatDate(item.created_at)}
                        </span>
                        <button
                          onClick={() => handleDelete(item)}
                          disabled={deletingId === item.id}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md border border-red-200 text-red-400 hover:text-red-600 hover:border-red-300 hover:bg-red-50 transition-colors disabled:opacity-40"
                          title="delete"
                        >
                          {deletingId === item.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Trash2 size={13} />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs text-stone-400">PIC</span>
                      <span className="text-sm font-medium text-stone-700">
                        {item.pic || "-"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1.5 border-t border-dashed border-stone-100">
                      <span className="flex-1 text-xs font-scan-mono text-stone-600 break-all">
                        {item.value}
                      </span>
                      <button
                        onClick={() => handleCopy(item)}
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-md border shrink-0 transition-colors ${
                          copiedId === item.id
                            ? "border-emerald-300 bg-emerald-50 text-emerald-600"
                            : "border-stone-200 bg-white text-stone-400 hover:text-cyan-600 hover:border-cyan-300 hover:bg-cyan-50"
                        }`}
                        title="Copy value"
                      >
                        {copiedId === item.id ? (
                          <Check size={13} />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* ===== Pagination ===== */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 mt-4 pt-4 border-t border-stone-100">
                <div className="flex items-center gap-1 order-1 sm:order-2">
                  <button
                    onClick={() => setPage(1)}
                    disabled={currentPage === 1}
                    className="flex items-center justify-center w-8 h-8 rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50 hover:text-cyan-600 hover:border-cyan-300 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-stone-500 disabled:hover:border-stone-200 transition-colors"
                    title="Halaman pertama"
                  >
                    <ChevronsLeft size={15} />
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="flex items-center justify-center w-8 h-8 rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50 hover:text-cyan-600 hover:border-cyan-300 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-stone-500 disabled:hover:border-stone-200 transition-colors"
                    title="Sebelumnya"
                  >
                    <ChevronLeft size={15} />
                  </button>

                  {pageNumbers.map((p, i) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${i}`}
                        className="w-8 h-8 flex items-center justify-center text-stone-400 text-sm"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`flex items-center justify-center w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                          p === currentPage
                            ? "bg-cyan-500 text-white"
                            : "border border-stone-200 text-stone-600 hover:bg-stone-50 hover:text-cyan-600 hover:border-cyan-300"
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}

                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="flex items-center justify-center w-8 h-8 rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50 hover:text-cyan-600 hover:border-cyan-300 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-stone-500 disabled:hover:border-stone-200 transition-colors"
                    title="Selanjutnya"
                  >
                    <ChevronRight size={15} />
                  </button>
                  <button
                    onClick={() => setPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="flex items-center justify-center w-8 h-8 rounded-lg border border-stone-200 text-stone-500 hover:bg-stone-50 hover:text-cyan-600 hover:border-cyan-300 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-stone-500 disabled:hover:border-stone-200 transition-colors"
                    title="Halaman terakhir"
                  >
                    <ChevronsRight size={15} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default History;
