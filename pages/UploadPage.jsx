import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { enhanceImage } from '../src/services/imageService';

export default function UploadPage({ username, isAuthenticated, onLogout }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;
    
    setIsLoading(true);
    
    try {
      // Send image for enhancement
      const enhancedImage = await enhanceImage(preview);
      
      // Check if we received the enhanced image data
      if (!enhancedImage) {
        throw new Error('No enhanced image received from server');
      }

      // Navigate to result page with both original and enhanced images
      navigate('/result', { 
        state: { 
          image: enhancedImage,
          originalImage: preview,
          result: 'suspicious'
        }
      });
      
      setIsLoading(false);
    } catch (error) {
      console.error('Error processing image:', error);
      setIsLoading(false);
      alert(error.message || 'Failed to process image. Please try again.');
      // Reset the form state
      setFile(null);
      setPreview(null);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header username={username} isAuthenticated={isAuthenticated} onLogout={onLogout} />
      <main className="flex-grow py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-primary mb-2">Document Verification</h1>
            <p className="text-gray-600">Upload a clear image of the document you want to verify for authenticity.</p>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6">
            <form onSubmit={handleSubmit}>
              <div className="mb-6">
                {preview ? (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                    <img src={preview} alt="Preview" className="max-h-80 mx-auto mb-4 rounded" />
                    <button
                      type="button"
                      onClick={triggerFileInput}
                      className="text-primary font-medium hover:text-primary-dark"
                    >
                      Choose a different file
                    </button>
                  </div>
                ) : (
                  <div 
                    className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center cursor-pointer hover:border-primary transition"
                    onClick={triggerFileInput}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <h3 className="mt-2 text-lg font-medium text-gray-900">Upload a document</h3>
                    <p className="mt-1 text-sm text-gray-500">PNG, JPG, or PDF up to 10MB</p>
                    <button
                      type="button"
                      className="mt-4 bg-primary text-white py-2 px-4 rounded-md hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                    >
                      Select File
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  accept="image/*,.pdf"
                />
              </div>
              
              <div className="flex justify-center">
                <button
                  type="submit"
                  disabled={!file || isLoading}
                  className={`py-3 px-8 rounded-lg text-white font-medium ${isLoading ? 'bg-gray-400' : 'bg-primary hover:bg-primary-dark'} transition duration-300 flex items-center`}
                >
                  {isLoading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Analyzing...
                    </>
                  ) : (
                    'Verify Document'
                  )}
                </button>
              </div>
            </form>
          </div>
          
          <div className="mt-8 bg-blue-50 rounded-lg p-4">
            <h3 className="text-lg font-medium text-blue-800 mb-2">Tips for best results:</h3>
            <ul className="list-disc list-inside text-blue-700 space-y-1">
              <li>Ensure the document is well-lit and all text is clearly visible</li>
              <li>Capture the entire document in the frame</li>
              <li>Avoid glare or reflections on shiny documents</li>
              <li>For IDs, capture both front and back sides separately</li>
            </ul>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}