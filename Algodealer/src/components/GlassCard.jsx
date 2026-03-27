import React from 'react';

const GlassCard = ({ children, className }) => {
  return (
    <div className={`
      relative overflow-hidden
      bg-opacity-10 bg-white 
      backdrop-blur-lg 
      border border-white/10 
      shadow-2xl rounded-2xl 
      p-6 text-white
      ${className}
    `}>
      {/* Glossy Reflection Effect */}
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
      
      {children}
    </div>
  );
};

export default GlassCard;