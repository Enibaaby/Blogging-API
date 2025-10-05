# Blogging API

A robust RESTful API for managing blog posts, complete with user authentication, role-based access control, search, sorting, and pagination functionalities. Built with Node.js, Express, and MongoDB (Mongoose).

## Features

*   **User Management:**
    *   User signup and sign-in.
    *   Stores `first_name`, `last_name`, `email`, and `password`.
*   **Authentication:**
    *   Secure JWT (JSON Web Token) based authentication.
    *   Tokens expire after 1 hour.
*   **Blog Management:**
    *   Blogs can be in `draft` or `published` states.
    *   Logged-in users can create blogs (defaulting to `draft`).
    *   Blog owners can update a blog's state (draft to published).
    *   Blog owners can edit and delete their own blogs.
    *   Blogs include `title`, `description`, `tags`, `author`, `timestamp`, `state`, `read_count`, `reading_time`, and `body`.
*   **Public Access:**
    *   Logged-in and non-logged-in users can view a list of all *published* blogs.
    *   Logged-in and non-logged-in users can view a single *published* blog.
    *   `read_count` is incremented upon viewing a single blog (except by its author if it's a draft).
    *   Author information (`first_name`, `last_name`, `email`) is included when fetching a single blog.
*   **Advanced Querying:**
    *   **Pagination:** Default 20 blogs per page for listings.
    *   **Filtering:** Filter user's blogs by `state` (`draft` or `published`).
    *   **Searching:** Public blog list is searchable by `author` name, `title`, and `tags`.
    *   **Ordering:** Public blog list is orderable by `read_count`, `reading_time`, and `timestamp`.
*   **Technology Stack:**
    *   Node.js (Runtime)
    *   Express.js (Web Framework)
    *   MongoDB (NoSQL Database)
    *   Mongoose (ODM for MongoDB)
    *   JWT (Authentication)
    *   Bcryptjs (Password Hashing)
*   **Architecture:**
    *   Follows the MVC (Model-View-Controller) pattern.
*   **Testing:**
    *   Comprehensive unit and integration tests using Jest and Supertest.

## Getting Started

Follow these instructions to get a copy of the project up and running on your local machine for development and testing purposes.

### Prerequisites

*   Node.js (v18 or higher recommended)
*   npm (comes with Node.js)
*   MongoDB (v6 or higher recommended), running either locally or accessible via a cloud service like MongoDB Atlas.

### Installation

1.  **Clone the repository:**
    ```bash
    git clone <your-repo-url>
    cd blogging-api
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Create a `.env` file:**
    Create a file named `.env` in the root of your project and add the following environment variables. Replace placeholders with your actual values.

    ```env
    MONGO_URI=mongodb://localhost:27017/blogging_app_dev
    MONGO_TEST_URI=mongodb://localhost:27017/blogging_app_test # For Jest tests
    JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
    JWT_LIFETIME=1h
    PORT=5000
    ```
    *   **`MONGO_URI`**: Your MongoDB connection string for development.
    *   **`MONGO_TEST_URI`**: Your MongoDB connection string for tests. It's recommended to use a separate database for testing to avoid data conflicts.
    *   **`JWT_SECRET`**: A strong, random string for signing JWTs. **Do not use this exact value in production.**
    *   **`JWT_LIFETIME`**: The duration for which JWT tokens are valid (e.g., `1h`, `1d`).
    *   **`PORT`**: The port the Express server will listen on.

4.  **Start MongoDB:**
    Ensure your MongoDB server is running.
    *   **Local MongoDB:** Start the `mongod` process (e.g., `mongod` in your terminal).
    *   **Docker:** If using Docker, ensure your container is up:
        ```bash
        docker run -d -p 27017:27017 --name mongo mongo
        ```
    *   **MongoDB Atlas:** If using Atlas, ensure your connection string is correct and your IP is whitelisted.

### Running the API

To start the development server:

```bash
npm run dev