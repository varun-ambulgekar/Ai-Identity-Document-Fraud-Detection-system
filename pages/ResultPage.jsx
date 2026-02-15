import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { analyzeDocument } from '../src/services/imageService';

export default function ResultPage({ username, isAuthenticated, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [analysisResult, setAnalysisResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { image, originalImage } = location.state || {};

  useEffect(() => {
    const analyzeImage = async () => {
      try {
        if (!image) {
          throw new Error('No image data provided');
        }
        const result = await analyzeDocument(image);
        setAnalysisResult(result);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    analyzeImage();
  }, [image]);

  // If no data, redirect to upload page
  if (!image) {
    navigate('/upload');
    return null;
  }

  // Use backend's status to determine document classification
  const status = analysisResult?.status || 'unknown';
  const isAuthentic = status === 'authentic';
  const isFraudulent = status === 'fraud' || status === 'suspicious';

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header username={username} isAuthenticated={isAuthenticated} onLogout={onLogout} />
        <div className="flex-grow flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
            <h2 className="mt-6 text-xl font-semibold text-gray-900">Analyzing document...</h2>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header username={username} isAuthenticated={isAuthenticated} onLogout={onLogout} />
        <div className="flex-grow flex items-center justify-center">
          <div className="text-center text-red-600">
            <h2 className="text-xl font-semibold">Error: {error}</h2>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header username={username} isAuthenticated={isAuthenticated} onLogout={onLogout} />
      <main className="flex-grow py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-primary mb-2">Document Analysis Result</h1>
            <p className="text-gray-600">Analysis of your document is complete</p>
          </div>

          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            {/* Image Comparison */}
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Image Comparison</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-md font-medium mb-2">Original Image</h4>
                  <img src={originalImage} alt="Original document" className="w-full rounded" />
                </div>
                <div>
                  <h4 className="text-md font-medium mb-2">Enhanced Image</h4>
                  <img src={image} alt="Enhanced document" className="w-full rounded" />
                </div>
              </div>
            </div>

            {/* Authenticity Score */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Authenticity Score</h2>
                <div className={`text-2xl font-bold ${isAuthentic ? 'text-green-600' : 'text-red-600'}`}>
                  {analysisResult?.authenticity_score}%
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className={`h-2.5 rounded-full ${isAuthentic ? 'bg-green-600' : 'bg-red-600'}`}
                  style={{ width: `${analysisResult?.authenticity_score}%` }}
                ></div>
              </div>
            </div>

            {/* Document Status */}
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Document Status</h3>
              <div
                className={`inline-flex items-center px-4 py-2 rounded-full ${
                  isAuthentic ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}
              >
                <span className="text-sm font-medium">
                  {isAuthentic ? 'Authentic Document' : 'Fraudulent / Suspicious Document'}
                </span>
              </div>
            </div>

            {/* Suspicious Elements */}
            {isFraudulent && analysisResult?.suspicious_elements?.length > 0 && (
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-700 mb-4">Suspicious Elements Detected</h3>
                <ul className="space-y-3">
                  {analysisResult.suspicious_elements.map((element, index) => (
                    <li key={index} className="flex items-start bg-red-50 p-3 rounded-lg">
                      <span className="flex-shrink-0 h-5 w-5 text-red-500">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </span>
                      <span className="ml-2 text-red-700">{element}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="bg-gray-50 px-6 py-4 flex justify-between items-center">
              <p className="text-gray-600 text-sm">
                Analysis completed on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
              </p>
              <button
                onClick={() => navigate('/upload')}
                className="bg-primary text-white py-2 px-6 rounded-md hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                Verify Another Document
              </button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
