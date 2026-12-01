import React, { useState, useEffect } from 'react';
import API from '../services/api';

export default function InventoryPage() {
  const [inventory, setInventory] = useState([]);

  useEffect(() => {
    API.get('/inventories')
      .then(res => setInventory(res.data.data || []))
      .catch(() => setInventory([]));
  }, []);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Branch Stock & Inventory Control</h1>

      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-100 border-b text-gray-600 text-sm">
              <th className="p-4">Branch ID</th>
              <th className="p-4">Product ID</th>
              <th className="p-4">Available Stock</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {inventory.length === 0 ? (
              <tr>
                <td colSpan="4" className="p-6 text-center text-gray-400">Inventory data loading or not synced yet.</td>
              </tr>
            ) : (
              inventory.map(item => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="p-4 font-medium">Branch #{item.branch_id}</td>
                  <td className="p-4">Product #{item.product_id}</td>
                  <td className="p-4 font-bold">{item.available_stock} units</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${item.available_stock > 5 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {item.available_stock > 5 ? 'In Stock' : 'Low Stock'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}