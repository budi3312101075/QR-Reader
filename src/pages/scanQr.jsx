import { useEffect, useRef, useState, useCallback } from "react";
import {
  BrowserMultiFormatReader,
  NotFoundException,
  BarcodeFormat,
} from "@zxing/library";
import {
  Video,
  VideoOff,
  Upload,
  Trash2,
  AlertTriangle,
  PackageSearch,
  Copy,
  Check,
} from "lucide-react";
import Swal from "sweetalert2";
import { getBarcodeInfo } from "../utils/Utils";
import { toBlob } from "html-to-image";
import { Layout } from "../components/Layout";
import axios from "axios";

const TYPE_STYLES = {
  QR_CODE: "text-red-300 border-red-300/40 bg-red-300/10 font-bold",
  EAN_13: "text-red-300 border-red-300/40 bg-red-300/10 font-bold",
  JAN_CODE: "text-red-300 border-red-300/40 bg-red-300/10 font-bold",
  UPC_A: "text-red-300 border-red-300/40 bg-red-300/10 font-bold",
  CODE_39: "text-red-300 border-red-300/40 bg-red-300/10 font-bold",
  CODE_128: "text-red-300 border-red-300/40 bg-red-300/10 font-bold",
  CODABAR: "text-red-300 border-red-300/40 bg-red-300/10 font-bold",
  DATA_MATRIX: "text-red-300 border-red-300/40 bg-red-300/10 font-bold",
};

export default function ScanQr() {
  const cardRef = useRef(null);
  const videoRef = useRef(null);
  const readerRef = useRef(null);
  const fileInputRef = useRef(null);

  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [pic, setPic] = useState("");
  const [lastResult, setLastResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

  const picRef = useRef("");
  const processingRef = useRef(false);

  useEffect(() => {
    picRef.current = pic;
  }, [pic]);

  useEffect(() => {
    readerRef.current = new BrowserMultiFormatReader();

    const loadDevices = async () => {
      try {
        const tempStream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });
        tempStream.getTracks().forEach((t) => t.stop());

        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = allDevices.filter((d) => d.kind === "videoinput");

        setDevices(videoDevices);
        if (videoDevices.length > 0) {
          const backCam = videoDevices.find((d) =>
            d.label.toLowerCase().includes("back"),
          );
          setSelectedDeviceId((backCam || videoDevices[0]).deviceId);
        }
      } catch (err) {
        setError(
          "Gagal akses kamera. Cek permission browser (izinkan akses camera).",
        );
      }
    };

    loadDevices();

    return () => {
      readerRef.current?.reset();
    };
  }, []);

  const handleDecoded = useCallback(async (rawFormat, value) => {
    if (processingRef.current) return;
    processingRef.current = true;

    try {
      const { resolvedType, info, market } = getBarcodeInfo(rawFormat, value);

      const res = await Swal.fire({
        title: "Konfirmasi Scan",
        html: `
        <div style="text-align:left;font-size:14px;line-height:1.6">
          <div><b>PIC</b> : ${picRef.current || "-"}</div>
          <div><b>Type</b> : ${resolvedType}</div>
          <div style="word-break:break-all"><b>Value</b> : ${value}</div>
        </div>
      `,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Simpan ke Log",
        cancelButtonText: "Batal",
        confirmButtonColor: "#22d3ee",
        cancelButtonColor: "#ef4444",
        reverseButtons: true,
      });

      if (!res.isConfirmed) return;

      const result = {
        format: resolvedType,
        rawValue: value,
        info,
        market,
        pic: picRef.current,
        scannedAt: new Date().toLocaleTimeString(),
      };

      await axios.post(`${import.meta.env.VITE_API_URL}/history`, {
        pic: result.pic,
        format: result.format,
        value: result.rawValue,
      });

      setLastResult(result);
      setHistory((prev) => [result, ...prev].slice(0, 20));

      await Swal.fire({
        title: "Berhasil",
        text: "Data berhasil disimpan ke log.",
        icon: "success",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error("Gagal menyimpan history:", error);

      Swal.fire({
        title: "Gagal",
        text: error?.response?.data?.message || "Data gagal disimpan ke log.",
        icon: "error",
      });
    } finally {
      processingRef.current = false;
    }
  }, []);

  const copyCardAsImage = useCallback(async () => {
    if (!cardRef.current) return;
    try {
      const blob = await toBlob(cardRef.current, {
        pixelRatio: 2,
        backgroundColor: "#F0EBDD",
        cacheBust: true,
      });
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      setError("Gagal copy card sebagai gambar.");
    }
  }, []);

  const startScan = useCallback(() => {
    if (!selectedDeviceId || !readerRef.current) return;
    if (!picRef.current.trim()) {
      setError("Isi PIC dulu sebelum mulai scan.");
      return;
    }

    setError("");
    setIsScanning(true);

    readerRef.current.decodeFromVideoDevice(
      selectedDeviceId,
      videoRef.current,
      (result, err) => {
        if (result) {
          const formatValue = result.getBarcodeFormat
            ? result.getBarcodeFormat()
            : result.format;
          const rawFormat = BarcodeFormat[formatValue] || String(formatValue);
          handleDecoded(rawFormat, result.getText());
        }
        if (err && !(err instanceof NotFoundException)) {
          setError(err.message || "Gagal decode barcode.");
        }
      },
    );
  }, [selectedDeviceId, handleDecoded]);

  const stopScan = useCallback(() => {
    readerRef.current?.reset();
    setIsScanning(false);
  }, []);

  const handleFileUpload = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!pic.trim()) {
        setError("Isi PIC dulu sebelum upload gambar.");
        e.target.value = "";
        return;
      }

      if (isScanning) stopScan();

      setError("");
      const imageUrl = URL.createObjectURL(file);
      const imageReader = new BrowserMultiFormatReader();

      imageReader
        .decodeFromImageUrl(imageUrl)
        .then((result) => {
          const formatValue = result.getBarcodeFormat
            ? result.getBarcodeFormat()
            : result.format;
          const rawFormat = BarcodeFormat[formatValue] || String(formatValue);
          handleDecoded(rawFormat, result.getText());
        })
        .catch(() => {
          setError(
            "Gagal baca barcode dari gambar. Pastikan foto jelas, tidak blur/miring, dan barcode utuh dalam frame.",
          );
        })
        .finally(() => {
          URL.revokeObjectURL(imageUrl);
          e.target.value = "";
        });
    },
    [isScanning, stopScan, handleDecoded, pic],
  );

  const clearHistory = () => {
    setHistory([]);
    setLastResult(null);
  };

  const scanDisabled = !selectedDeviceId || !pic.trim();

  return (
    <Layout>
      <div className="min-h-screen w-full bg-white">
        <div className="max-w-5xl mx-auto p-3 sm:p-6 bg-white">
          <div className="flex justify-between mb-4 sm:mb-5">
            <div className="text-stone-600">
              <p className="font-scan-mono text-[9px] sm:text-[10px] tracking-[0.2em] sm:tracking-[0.25em] uppercase mb-1">
                IK Engineering // QR SCAN
              </p>
              <h1 className="font-scan-display text-xl sm:text-2xl md:text-3xl font-semibold uppercase tracking-tight">
                QR SCAN
              </h1>
              <p className="text-sm text-stone-500 mt-1"></p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-3 sm:gap-4">
            {/* ===== Kolom kiri: viewport scanner ===== */}
            <div className="bg-[#12161A] border border-white/10 rounded-xl sm:rounded-2xl p-2.5 sm:p-4">
              <div className="relative aspect-video rounded-lg sm:rounded-xl overflow-hidden border border-white/10 bg-black">
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  muted
                />

                {/* Reticle corners */}
                {[
                  "top-2 left-2 sm:top-3 sm:left-3 border-t-2 border-l-2",
                  "top-2 right-2 sm:top-3 sm:right-3 border-t-2 border-r-2",
                  "bottom-2 left-2 sm:bottom-3 sm:left-3 border-b-2 border-l-2",
                  "bottom-2 right-2 sm:bottom-3 sm:right-3 border-b-2 border-r-2",
                ].map((pos, i) => (
                  <div
                    key={i}
                    className={`absolute w-4 h-4 sm:w-6 sm:h-6 border-cyan-400/60 ${pos}`}
                  />
                ))}

                {/* Laser scanline, cuma muncul pas aktif scan */}
                {isScanning && (
                  <div
                    className="scanline-beam absolute left-0 right-0 h-[2px]"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent, #46E0C5, transparent)",
                      boxShadow: "0 0 8px 1px #46E0C5",
                    }}
                    aria-hidden="true"
                  />
                )}

                {!isScanning && devices.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-stone-500 text-xs sm:text-sm font-scan-mono text-center px-4">
                    NO CAMERA DETECTED
                  </div>
                )}
              </div>

              {/* Input PIC — wajib diisi dulu */}
              <div className="flex flex-wrap items-center gap-2 mt-3 sm:mt-4">
                <h1 className="text-white text-xs sm:text-sm shrink-0">
                  PIC :
                </h1>
                <input
                  type="text"
                  placeholder="Nama PIC..."
                  value={pic}
                  onChange={(e) => setPic(e.target.value)}
                  disabled={isScanning}
                  className={`flex-1 min-w-[120px] bg-[#0E1113] border text-xs sm:text-sm rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:opacity-50 ${
                    pic.trim()
                      ? "border-white/10 text-stone-200"
                      : "border-amber-400/60 text-amber-300"
                  }`}
                />
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center gap-2 mt-2.5 sm:mt-3">
                <h1 className="text-white text-xs sm:text-sm w-full sm:w-auto">
                  Select Camera :
                </h1>
                <select
                  className="w-full sm:w-auto flex-1 sm:flex-none bg-[#0E1113] border border-white/10 text-stone-200 text-xs sm:text-sm rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:opacity-40"
                  value={selectedDeviceId}
                  onChange={(e) => setSelectedDeviceId(e.target.value)}
                  disabled={isScanning}
                >
                  {devices.length === 0 && (
                    <option>Tidak ada kamera terdeteksi</option>
                  )}
                  {devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || `Camera ${d.deviceId.slice(0, 6)}`}
                    </option>
                  ))}
                </select>

                {!isScanning ? (
                  <button
                    className="flex items-center justify-center gap-2 bg-cyan-400 text-[#0E1113] font-semibold text-xs sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:opacity-40 flex-1 sm:flex-none"
                    onClick={startScan}
                    disabled={scanDisabled}
                  >
                    <Video size={14} className="sm:w-4 sm:h-4" /> Start Scan
                  </button>
                ) : (
                  <button
                    className="flex items-center justify-center gap-2 bg-red-500/90 text-white font-semibold text-xs sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60 flex-1 sm:flex-none"
                    onClick={stopScan}
                  >
                    <VideoOff size={14} className="sm:w-4 sm:h-4" /> Stop Scan
                  </button>
                )}

                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  className="flex items-center justify-center gap-2 border border-white/15 text-stone-300 text-xs sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 disabled:opacity-40 flex-1 sm:flex-none"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={scanDisabled}
                >
                  <Upload size={14} className="sm:w-4 sm:h-4" /> Upload
                </button>

                <button
                  className="flex items-center justify-center gap-2 text-stone-500 text-xs sm:text-sm px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg hover:bg-white/5 hover:text-stone-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 w-full sm:w-auto sm:ml-auto"
                  onClick={clearHistory}
                >
                  <Trash2 size={14} className="sm:w-4 sm:h-4" /> Clear Log
                </button>
              </div>

              {error && (
                <div className="flex items-start gap-2 mt-3 border-l-2 border-amber-400 bg-amber-400/10 text-amber-200 text-xs sm:text-sm rounded-r-lg px-2.5 sm:px-3 py-2">
                  <AlertTriangle
                    size={14}
                    className="shrink-0 mt-0.5 sm:w-4 sm:h-4"
                  />
                  {error}
                </div>
              )}

              {/* Manifest log */}
              {history.length > 0 && (
                <div className="mt-4 sm:mt-5">
                  <p className="font-scan-mono text-[9px] sm:text-[10px] tracking-[0.15em] sm:tracking-[0.2em] text-stone-500 uppercase mb-2">
                    Scan Log
                  </p>
                  <div className="max-h-48 sm:max-h-56 overflow-y-auto rounded-lg border border-white/10 divide-y divide-white/5">
                    {history.map((h, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 sm:gap-3 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs font-scan-mono text-stone-400 hover:bg-white/5"
                      >
                        <span className="text-stone-600 shrink-0 hidden xs:inline">
                          {h.scannedAt}
                        </span>
                        <span className="text-stone-500 shrink-0">
                          {h.pic || "-"}
                        </span>
                        <span
                          className={`shrink-0 px-1 sm:px-1.5 py-0.5 rounded border text-[9px] sm:text-[10px] ${
                            TYPE_STYLES[h.format] ||
                            "text-stone-400 border-white/15 bg-white/5"
                          }`}
                        >
                          {h.format}
                        </span>
                        <span className="text-stone-300 truncate flex-1">
                          {h.rawValue}
                        </span>
                        <span className="text-stone-500 shrink-0 hidden sm:inline">
                          {h.market || "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ===== Kolom kanan: hasil sebagai label ticket ===== */}
            <div>
              {lastResult ? (
                lastResult.info ? (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-scan-mono text-[9px] sm:text-[10px] tracking-[0.15em] sm:tracking-[0.2em] text-black uppercase">
                        Result Card
                      </p>
                      <button
                        onClick={copyCardAsImage}
                        disabled={copied}
                        className={`flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-medium px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 ${
                          copied
                            ? "border-green-400/40 text-green-400 bg-green-400/10"
                            : "border-black/15 text-black/70 hover:bg-black/5 hover:text-black"
                        }`}
                      >
                        {copied ? (
                          <>
                            <Check size={12} className="sm:w-3.5 sm:h-3.5" />{" "}
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy size={12} className="sm:w-3.5 sm:h-3.5" />{" "}
                            Copy as Image
                          </>
                        )}
                      </button>
                    </div>

                    <div
                      ref={cardRef}
                      className="relative bg-[#F0EBDD] text-[#1C1A15] rounded-lg p-4 sm:p-5 shadow-xl overflow-hidden"
                    >
                      {/* strip barcode dekoratif */}
                      <div
                        className="h-3 sm:h-4 w-full mb-3 sm:mb-4 rounded-sm opacity-80"
                        style={{
                          backgroundImage:
                            "repeating-linear-gradient(90deg, #1C1A15 0 2px, transparent 2px 5px)",
                        }}
                        aria-hidden="true"
                      />

                      <div className="mb-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[10px] sm:text-[11px] font-scan-mono ${
                            TYPE_STYLES[lastResult.format] ||
                            "text-stone-700 border-stone-400 bg-stone-200"
                          }`}
                        >
                          {lastResult.format}
                        </span>
                      </div>

                      <dl className="font-scan-mono text-xs sm:text-sm space-y-2">
                        <div className="flex justify-between gap-2 border-b border-dotted border-[#1C1A15]/30 pb-1">
                          <dt className="text-[#1C1A15]/60">PIC</dt>
                          <dd className="text-right">
                            {lastResult.pic || "-"}
                          </dd>
                        </div>

                        <div className="flex justify-between gap-2 border-b border-dotted border-[#1C1A15]/30 pb-1">
                          <dt className="text-[#1C1A15]/60">Type</dt>
                          <dd className="text-right">{lastResult.info.name}</dd>
                        </div>

                        <div className="border-b border-dotted border-[#1C1A15]/30 pb-1">
                          <dt className="text-[#1C1A15]/60 mb-1">Usage</dt>
                          <dd>
                            <ul className="list-disc list-inside space-y-0.5">
                              {lastResult.info.usage.map((u, i) => (
                                <li key={i}>{u}</li>
                              ))}
                            </ul>
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2 pt-1 text-[10px] sm:text-xs">
                          <dt>Value Scan</dt>
                          <dd className="text-right break-all text-red-600">
                            {lastResult.rawValue}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </>
                ) : (
                  <div className="bg-[#12161A] border border-amber-400/30 rounded-xl sm:rounded-2xl p-4 sm:p-5 text-xs sm:text-sm text-amber-200">
                    <p className="font-scan-mono text-[10px] sm:text-xs uppercase tracking-widest mb-1 text-amber-400/70">
                      Not catalogued
                    </p>
                    Format <b>{lastResult.format}</b> terdeteksi, tapi belum ada
                    di tabel referensi.
                    <p className="text-stone-500 text-[10px] sm:text-xs mt-2 break-all font-scan-mono">
                      {lastResult.rawValue}
                    </p>
                  </div>
                )
              ) : (
                <div className="flex flex-col items-center justify-center text-center border border-dashed border-white/10 rounded-xl sm:rounded-2xl p-6 sm:p-10 h-full text-stone-600">
                  <PackageSearch size={22} className="mb-3 sm:w-7 sm:h-7" />
                  <p className="text-xs sm:text-sm font-scan-mono">
                    No barcode has been scanned yet
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
