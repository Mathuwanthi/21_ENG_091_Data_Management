import React from "react"
import logo from "../assets/logo.jpg"
import { FaBoxes } from "react-icons/fa"

const PageLayout = ({ title, description, children }) => {
  return (
    <div className="bg-gradient-to-br from-gray-950 via-black to-gray-900 min-h-screen p-3 sm:p-4">
      <div className="bg-white rounded-2xl h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2rem)] overflow-hidden relative shadow-2xl border border-gray-600">

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
          <img
            src={logo}
            alt="Watermark"
            className="h-[350px] sm:h-[400px] lg:h-[500px] object-cover opacity-[0.04] select-none"
          />
        </div>

        {/* Scrollable content */}
        <div className="h-full overflow-y-auto relative z-10 scrollbar-hide">
          {title && (
            <div className="relative bg-gradient-to-br from-black via-gray-900 to-gray-950 overflow-hidden">
              <div className="absolute inset-0 opacity-[0.03]" style={{
                backgroundImage: `linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)`,
                backgroundSize: '50px 50px'
              }}></div>

              <div className="absolute top-0 right-1/4 w-96 h-96 bg-white/[0.02] rounded-full blur-3xl"></div>
              <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-white/[0.02] rounded-full blur-3xl"></div>

              <div className="relative z-10 px-4 sm:px-6 md:px-10 py-8 sm:py-10 md:py-12">
                <div className="flex items-center gap-2 text-gray-400 text-xs sm:text-sm mb-4 font-medium">
                  <FaBoxes className="text-white/90 text-base" />
                  <span className="text-white/90">Stock Master</span>
                  <span className="text-gray-600">/</span>
                  <span>{title}</span>
                </div>

                {/* Title & Description */}
                <div className="space-y-3">
                  <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white tracking-tight">
                    {title}
                  </h1>

                  {description && (
                    <p className="text-gray-400 text-sm sm:text-base md:text-lg max-w-3xl leading-relaxed">
                      {description}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center gap-2">
                  <div className="h-[2px] w-16 bg-gradient-to-r from-white to-transparent rounded-full"></div>
                  <div className="h-[2px] w-8 bg-gradient-to-r from-white/60 to-transparent rounded-full"></div>
                  <div className="h-[2px] w-4 bg-gradient-to-r from-white/30 to-transparent rounded-full"></div>
                </div>
              </div>

              <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-none">
                <svg className="relative block w-full h-8 sm:h-10 md:h-12" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 100" preserveAspectRatio="none">
                  <path d="M0,50 C360,80 720,80 1080,50 C1260,35 1380,35 1440,45 L1440,100 L0,100 Z" fill="white" opacity="0.1"></path>
                  <path d="M0,60 C240,30 480,30 720,60 C960,90 1200,90 1440,70 L1440,100 L0,100 Z" fill="white"></path>
                </svg>
              </div>
            </div>
          )}

          {/* Content Area */}
          <div className="px-4 sm:px-6 md:px-10 py-6 sm:py-8 md:py-10">
            {children}
          </div>
        </div>
      </div>

      <style jsx="true">{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  )
}

export default PageLayout