import React, { useEffect, useState } from 'react';
import { getUserImages } from '../src/services/authService';
import Header from './Header';
import Footer from './Footer';

const ImageHistory = ({ username, isAuthenticated, onLogout }) => {
    const [images, setImages] = useState([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadImages();
    }, []);

    const loadImages = async () => {
        try {
            const userImages = await getUserImages();
            setImages(userImages);
            setLoading(false);
        } catch (err) {
            setError('Failed to load images');
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col">
                <Header username={username} isAuthenticated={isAuthenticated} onLogout={onLogout} />
                <div className="flex-grow flex justify-center items-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
                </div>
                <Footer />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex flex-col">
                <Header username={username} isAuthenticated={isAuthenticated} onLogout={onLogout} />
                <div className="flex-grow flex justify-center items-center">
                    <div className="text-center text-red-600 p-4">
                        {error}
                    </div>
                </div>
                <Footer />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col">
            <Header username={username} isAuthenticated={isAuthenticated} onLogout={onLogout} />
            <main className="flex-grow container mx-auto px-4 py-8">
                <h2 className="text-2xl font-bold mb-6">Your Verification History</h2>
                {images.length === 0 ? (
                    <p className="text-gray-600 text-center">No images found in your history.</p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {images.map((image) => (
                            <div key={image.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                                <div className="p-4">
                                    <p className="text-sm text-gray-500 mb-2">
                                        {new Date(image.created_at).toLocaleDateString()}
                                    </p>
                                    <div className="space-y-4">
                                        <div>
                                            <h3 className="text-sm font-medium text-gray-700 mb-2">Original Image</h3>
                                            <img
                                                src={`data:image/png;base64,${image.original_image}`}
                                                alt="Original"
                                                className="w-full h-48 object-cover rounded"
                                            />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-medium text-gray-700 mb-2">Enhanced Image</h3>
                                            <img
                                                src={`data:image/png;base64,${image.enhanced_image}`}
                                                alt="Enhanced"
                                                className="w-full h-48 object-cover rounded"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
            <Footer />
        </div>
    );
};

export default ImageHistory;