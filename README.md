# Brandlift Website

Welcome to the Brandlift website project! This Angular application serves as a platform for our PR and social media agency, showcasing our services, portfolio, insights, and more.

## Project Structure

The project is organized as follows:

```
brandlift-website
├── src
│   ├── app
│   │   ├── components
│   │   │   ├── header          # Header component for navigation
│   │   │   ├── footer          # Footer component for copyright and links
│   │   │   └── shared          # Shared components like buttons
│   │   ├── pages               # Different pages of the website
│   │   │   ├── home            # Home page
│   │   │   ├── services        # Services page
│   │   │   ├── about           # About page
│   │   │   ├── portfolio       # Portfolio page
│   │   │   ├── insights        # Insights page
│   │   │   └── contact         # Contact page
│   │   ├── services            # Services for SEO, content, and contact
│   │   ├── models              # Data models for services, projects, and articles
│   │   ├── app-routing.module.ts # Routing configuration
│   │   ├── app.module.ts       # Root module
│   │   ├── app.component.ts     # Root component
│   │   ├── app.component.html    # Root component template
│   │   └── app.component.scss     # Root component styles
│   ├── assets                   # Static assets like icons and data
│   ├── environments             # Environment configurations
│   ├── index.html              # Main HTML file
│   ├── main.ts                 # Entry point for the application
│   └── styles.scss             # Global styles
├── angular.json                # Angular CLI configuration
├── package.json                # Project dependencies and scripts
├── tsconfig.json               # TypeScript configuration
└── tsconfig.app.json           # TypeScript configuration for the application
```

## Getting Started

To get started with the Brandlift website, follow these steps:

1. **Clone the repository:**
   ```
   git clone <repository-url>
   cd brandlift-website
   ```

2. **Install dependencies:**
   ```
   npm install
   ```

3. **Run the application:**
   ```
   ng serve
   ```

4. **Open your browser and navigate to:**
   ```
   http://localhost:4200
   ```

## Features

- **Responsive Design:** The website is built with Material Design principles, ensuring a modern and user-friendly experience across devices.
- **Dynamic Content:** Pages are populated with data from JSON files, allowing for easy updates and management.
- **SEO Optimized:** The application includes services for managing SEO-related tasks to enhance visibility.

## Authentication and Admin Architecture

Brandlift now includes a full-stack authentication and admin workflow:

- **Secure auth API:** `backend/server.js` provides signup, login, JWT session validation, and protected user profile endpoints.
- **Password security:** User passwords are hashed with bcrypt before persistence.
- **JWT-protected routes:** Angular uses an HTTP interceptor to attach bearer tokens and route guards to protect client and admin pages.
- **Strict super-admin lock:** Admin API endpoints are only accessible to the two emails configured in `SUPER_ADMIN_EMAILS`.
- **Admin campaign portal:** Super-admins can view all clients and send newsletter campaigns directly from the admin dashboard.

## Full-Stack Local Development

1. Install dependencies:

   ```
   npm install
   ```

2. Configure environment variables:

   - Copy `backend/.env.example` values into your shell environment.
   - Set a strong `JWT_SECRET`.
   - Set `SUPER_ADMIN_EMAILS` to your two co-founder addresses.
   - Add SMTP values if you want real outbound newsletter delivery.

3. Start the backend API:

   ```
   npm run start:api
   ```

4. Start Angular frontend (with API proxy):

   ```
   npm start
   ```

5. Open:

   ```
   http://localhost:4200
   ```

## Google Analytics

Google Analytics 4 is loaded only after a visitor accepts analytics in the cookie banner. Page views, checkout starts, successful contact requests, and completed checkouts are tracked without sending form details or checkout identifiers.

Before deploying, set `googleAnalyticsId` in `src/environments/environment.prod.ts` to the GA4 measurement ID for the production website (format: `G-...`). It is intentionally empty by default, so analytics stays disabled until configured. Visitors can change or withdraw consent using Cookie settings in the footer.

## Seasonal website themes

Super-admins can choose a default theme and add or remove dated seasonal themes in the admin dashboard. Each seasonal theme changes the site's colors and adds decorative artwork across pages. Scheduled themes override the default for their inclusive start and end dates in the `Europe/Brussels` time zone. Schedules cannot overlap and do not repeat automatically; after a schedule ends, the default theme returns. Changes are saved in the backend database and open pages check for updates every minute.

## Contributing

We welcome contributions to improve the Brandlift website. Please fork the repository and submit a pull request for any changes or enhancements.

## License

This project is licensed under the MIT License. See the LICENSE file for details.