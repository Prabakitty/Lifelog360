# Daily Logs Redesign for LifeLog 360

## Overview
The Daily Logs module of the LifeLog 360 app has been redesigned to enhance user experience and functionality. This module allows users to create, view, edit, and manage their daily logs seamlessly. The redesign incorporates a modern UI, optimized state management using Redux, and efficient data handling with Supabase.

## Features
- **User-Friendly Interface**: A clean and intuitive design for easy navigation and interaction.
- **CRUD Operations**: Full support for creating, reading, updating, and deleting daily logs.
- **State Management**: Utilizes Redux for managing application state effectively.
- **Supabase Integration**: Connects to Supabase for real-time data synchronization and storage.
- **Custom Hooks**: Implements custom hooks for managing daily logs and synchronizing with the backend.
- **Responsive Design**: Ensures compatibility across various devices and screen sizes.

## Project Structure
The project is organized into several key directories:

- **src/app**: Contains navigation and provider components.
- **src/features/dailyLogs**: Houses all components, hooks, screens, state management, services, and utilities related to daily logs.
- **src/shared**: Includes shared components, styles, hooks, and utilities used across the application.
- **src/store**: Manages the Redux store setup and configuration.
- **src/services**: Contains API and Supabase client configurations.

## Installation
1. Clone the repository:
   ```
   git clone <repository-url>
   ```
2. Navigate to the project directory:
   ```
   cd lifelog-360-daily-logs-redesign
   ```
3. Install dependencies:
   ```
   npm install
   ```
4. Set up environment variables by copying `.env.example` to `.env` and filling in the required values.
5. Start the development server:
   ```
   npm start
   ```

## Usage
- Launch the app on your device or emulator.
- Navigate to the Daily Logs module to create, view, and manage your daily logs.
- Use the filters to sort logs based on mood or tags.

## Contributing
Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License
This project is licensed under the MIT License. See the LICENSE file for more details.