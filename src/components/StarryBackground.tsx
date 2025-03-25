import React, { useEffect, useRef } from 'react';

const StarryBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const stars: {
      x: number;
      y: number;
      size: number;
      opacity: number;
      twinkleSpeed: number;
      color: string;
    }[] = [];
    
    for (let i = 0; i < 180; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      
      const size = Math.random() < 0.1 
        ? Math.random() * 2.5 + 1.5 
        : Math.random() * 1.5 + 0.5;

      const opacity = Math.random() * 0.5 + 0.3;
      
      const twinkleSpeed = Math.random() * 0.02 + 0.001;
      
      const colors = [
        'rgba(255, 255, 255, 1)',
        'rgba(173, 216, 230, 1)',  
        'rgba(240, 248, 255, 1)',   
        'rgba(176, 196, 222, 1)',  
      ];
      const color = colors[Math.floor(Math.random() * colors.length)];
      
      stars.push({ x, y, size, opacity, twinkleSpeed, color });
    }

    let animationFrameId: number;
    let time = 0;
    
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      time += 0.01;
      
      stars.forEach(star => {
        const twinkle = Math.sin(time * star.twinkleSpeed * 100) * 0.3 + 0.7;
        
        ctx.beginPath();
        
        const gradient = ctx.createRadialGradient(
          star.x, star.y, 0,
          star.x, star.y, star.size * 2
        );
        gradient.addColorStop(0, star.color.replace('1)', `${star.opacity * twinkle})`));
        gradient.addColorStop(1, star.color.replace('1)', '0)'));
        
        ctx.fillStyle = gradient;
        ctx.arc(star.x, star.y, star.size * 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = star.color.replace('1)', `${star.opacity * twinkle})`);
        ctx.fill();
      });
      
      animationFrameId = requestAnimationFrame(animate);
    };
    
    animate();
    
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute top-0 left-0 w-full h-full pointer-events-none"
      style={{ opacity: 0.7 }}
    />
  );
};

export default StarryBackground;