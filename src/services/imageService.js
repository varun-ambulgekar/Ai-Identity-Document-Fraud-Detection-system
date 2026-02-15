import axios from 'axios';

const API_URL = 'http://localhost:5001';

export const analyzeDocument = async (imageData) => {
  try {
    // First enhance the image
    const enhancedImage = await enhanceImage(imageData);
    
    // Then analyze the enhanced image
    // Get authentication token from localStorage
    const token = localStorage.getItem('token');
    
    const response = await axios.post(`${API_URL}/analyze-document`, { 
      image: enhancedImage,
      original_image: imageData
    }, {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    return {
      ...response.data,
      enhanced_image: enhancedImage,
      status: response.data.authenticity_score >= 85 ? 'authentic' : 'suspicious'
    };
  } catch (error) {
    throw new Error(error.response?.data?.error || 'Failed to analyze document');
  }
};

export const enhanceImage = async (imageData) => {
  try {
    // Validate image data
    if (!imageData) {
      throw new Error('No image data provided');
    }

    // Check authentication status
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (!isLoggedIn) {
      throw new Error('Please log in to enhance images');
    }

    // Get authentication token from localStorage
    const token = localStorage.getItem('token');

    // Ensure proper base64 format
    const base64Data = imageData.startsWith('data:') ? imageData : `data:image/jpeg;base64,${imageData}`;

    const response = await fetch('http://localhost:5001/enhance-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ image: base64Data }),
      mode: 'cors',
      credentials: 'include'
    }).catch(error => {
      throw new Error('Failed to connect to the enhancement server. Please ensure the server is running.');
    });

    if (!response.ok) {
      let errorMessage = 'Failed to enhance image';
      try {
        const error = await response.json();
        errorMessage = error.error || errorMessage;
      } catch (e) {
        errorMessage = `Server error (${response.status}): ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    if (!data.enhanced_image) {
      throw new Error('No enhanced image received from server');
    }

    return data.enhanced_image;
  } catch (error) {
    console.error('Error enhancing image:', error);
    throw new Error(error.message || 'Failed to process image. Please try again.');
  }
};