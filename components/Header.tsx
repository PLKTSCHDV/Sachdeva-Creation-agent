
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-white border-b border-gray-200 py-4 px-4 mb-4">
      <div className="max-w-5xl mx-auto flex flex-col items-center justify-center text-center">
        <h1 className="text-3xl font-extrabold text-amber-800 tracking-tight">Sachdeva Creation</h1>
        <p className="mt-1 text-sm text-gray-500 font-medium">
          Virtual Boutique Assistant / वर्चुअल बुटीक सहायक
        </p>
        <div className="mt-2 h-1 w-16 bg-amber-600 rounded-full"></div>
      </div>
    </header>
  );
};

export default Header;
