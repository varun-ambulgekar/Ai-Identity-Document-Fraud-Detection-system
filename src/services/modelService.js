class ModelService {
    constructor() {
        this.apiUrl = 'http://localhost:8000/api';
        this.initialized = true;
    }

    async checkHealth() {
        try {
            const response = await fetch(`${this.apiUrl}/health`);
            const data = await response.json();
            return data.status === 'ok' && data.model_loaded;
        } catch (error) {
            console.error('API health check failed:', error);
            return false;
        }
    }

    async detectFraud(imageData) {
        try {
            // Check if the API is available
            const isHealthy = await this.checkHealth();
            if (!isHealthy) {
                throw new Error('Fraud detection API is not available');
            }

            // Create form data to send the image
            const formData = new FormData();
            formData.append('file', imageData);

            // Send the image to the API
            const response = await fetch(`${this.apiUrl}/detect`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'API request failed');
            }

            // Process the API response
            const result = await response.json();
            
            // Format the response to match the expected frontend format
            return {
                authenticity_score: result.is_genuine ? 100 : 0,
                suspicious_elements: result.is_genuine ? [] : ['Potential fraudulent document detected'],
                prediction: result.is_genuine ? 'Genuine' : 'Fraudulent',
                confidence: result.confidence,
                processing_time: result.processing_time
            };
        } catch (error) {
            console.error('Error during fraud detection:', error);
            throw new Error('Failed to process image: ' + error.message);
        }
    }
}

export const modelService = new ModelService();