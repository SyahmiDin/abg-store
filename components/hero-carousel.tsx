"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const slides = [
  {
    image: "/images/products/books/Haji-Mabrur-Impianku-scaled.png",
    eyebrow: "Promosi Al Bayan",
    title: "Bacaan bermakna, pilihan untuk seisi keluarga",
    description: "Temui koleksi buku Islam dan produk makanan Al Bayan dalam satu platform yang mudah digunakan.",
    href: "/search?category=book",
    label: "Lihat koleksi buku",
  },
  {
    image: "/images/products/sambal/sambal-volcano.webp",
    eyebrow: "Pilihan Makanan",
    title: "Sambal Pedas Manja dan Volcano kini tersedia",
    description: "Dua tahap rasa untuk melengkapkan hidangan harian anda.",
    href: "/search?category=food",
    label: "Beli sambal",
  },
  {
    image: "/images/promos/promo-seller.svg",
    eyebrow: "Untuk Penjual",
    title: "Buka kedai dan urus produk secara tersusun",
    description: "Panel penjual dibina untuk katalog yang boleh berkembang kepada lebih banyak kategori.",
    href: "/seller",
    label: "Buka kedai",
  },
];

export function HeroCarousel() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setActive((value) => (value + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="hero" aria-label="Promosi">
      <div className="hero-frame">
        {slides.map((slide, index) => (
          <div className={`hero-slide ${index === active ? "active" : ""}`} key={slide.title} aria-hidden={index !== active}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.image} alt="" />
            <div className="hero-overlay">
              <div className="hero-copy">
                <div className="hero-eyebrow">{slide.eyebrow}</div>
                <h1>{slide.title}</h1>
                <p>{slide.description}</p>
                <Link className="button button-primary" href={slide.href}>{slide.label}</Link>
              </div>
            </div>
          </div>
        ))}
        <div className="hero-controls">
          {slides.map((slide, index) => (
            <button key={slide.title} className={`hero-dot ${index === active ? "active" : ""}`} onClick={() => setActive(index)} aria-label={`Paparkan promosi ${index + 1}`} />
          ))}
        </div>
      </div>
    </section>
  );
}
