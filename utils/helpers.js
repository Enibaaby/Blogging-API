/** 
 * calculates the estimated reading time for a given text
 * Assumes an average reading speed of 200 words per minute
 * @param {string} text - The body of the blog post to calculate reading time for
 * @returns {number} - The estimated reading time in minutes (rounded up)
*/

const calculateReadingTime = (text) => {
    const wordsPerMinute = 200;
    const wordCount = text.split(/\s+/).length; // Split by whitespace to count words
    
    const readingTime = Math.ceil(wordCount / wordsPerMinute);
    return readingTime;
};

module.exports = { calculateReadingTime };