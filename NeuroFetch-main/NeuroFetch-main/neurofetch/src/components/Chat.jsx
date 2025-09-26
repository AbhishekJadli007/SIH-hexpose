import React, { useState } from 'react';

function Chat({ onSend, history }) {
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState([]);

  const handleFileChange = (e) => {
    setFiles(Array.from(e.target.files));
  };

  const handleUpload = async () => {
    if (files.length === 0) {
      alert('Please select files to upload.');
      return;
    }

    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (data.success) {
        alert('Files processed successfully!');
        setFiles([]);
      } else {
        alert(`Upload failed: ${data.error}`);
      }
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  };

  const handleSend = () => {
    if (message.trim()) {
      onSend(message);
      setMessage('');
    }
  };

  return (
    <div className="mt-4">
      <h2 className="text-xl font-semibold">Chat</h2>
      <div className="border h-64 overflow-y-auto p-2 mb-2">
        {history.map((item, index) => (
          <div key={index} className="mb-2">
            <p><strong>You:</strong> {item.user}</p>
            <p><strong>Bot:</strong> {item.bot}</p>
          </div>
        ))}
      </div>
      <div className="mb-2">
        <input
          type="file"
          multiple
          accept=".pdf,.csv,.txt,.md,.png,.jpg,.jpeg"
          onChange={handleFileChange}
          className="mb-2"
        />
        <button
          onClick={handleUpload}
          className="bg-blue-500 text-white px-4 py-2 rounded mr-2"
        >
          Upload Files
        </button>
      </div>
      <input
        type="text"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Ask a question..."
        className="w-full p-2 border"
      />
      <button
        onClick={handleSend}
        className="bg-green-500 text-white px-4 py-2 rounded mt-2"
      >
        Send
      </button>
    </div>
  );
}

export default Chat;
