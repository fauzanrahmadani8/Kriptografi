import { useState } from "react";
import axios from "axios";

function App() {
  const [file, setFile] = useState(null);
  const [key, setKey] = useState("");
  const [result, setResult] = useState("");
  const [mode, setMode] = useState("encrypt");
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => setFile(e.target.files[0]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !key) {
      setResult("⚠️ Error: Pilih file dan masukkan kunci!");
      return;
    }
    setLoading(true);
    setResult("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("key", key);
    formData.append("algorithm", "chacha20-poly1305");

    try {
      const url = mode === "encrypt" 
        ? "http://localhost:3000/encrypt-file" 
        : "http://localhost:3000/decrypt-file";

      const res = await axios.post(url, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const downloadUrl = `http://localhost:3000/download/${res.data.filePath}`;
      setResult(`✅ File selesai! <a href="${downloadUrl}" target="_blank" download>Download hasil</a>`);
    } catch (err) {
      setResult("❌ Error: " + (err.response?.data?.error || err.message));
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h1 className="text-2xl font-bold text-center mb-6">🔐 Kriptografi ChaCha20</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">File:</label>
            <input
              type="file"
              onChange={handleFileChange}
              className="mt-1 block w-full border rounded p-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Kunci:</label>
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="mt-1 block w-full border rounded p-2"
              placeholder="Masukkan kunci rahasia"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Mode:</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="mt-1 block w-full border rounded p-2"
            >
              <option value="encrypt">Enkripsi</option>
              <option value="decrypt">Dekripsi</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
          >
            {loading ? "Memproses..." : "Proses"}
          </button>
        </form>
        {result && (
          <div
            className="mt-4 p-3 bg-gray-50 border rounded text-sm text-gray-800"
            dangerouslySetInnerHTML={{ __html: result }}
          />
        )}
      </div>
    </div>
  );
}

export default App;
