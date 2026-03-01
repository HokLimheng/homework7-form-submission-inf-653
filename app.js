const express = require('express');
const path = require('path');
const fs = require('fs');
const multiparty = require('multiparty');
const hbs = require('hbs');

const app = express();
const PORT = process.env.PORT || 3000;

// Set up Handlebars as the view engine
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// Register a simple equality helper for use in templates
hbs.registerHelper('eq', (a, b) => a === b);

app.use(express.static(path.join(__dirname, 'public')));

// Ensure the uploads directory exists
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// GET /register — Show the registration form
app.get('/register', (req, res) => {
  res.render('register');
});

// POST /register — Handle form submission with multiparty
app.post('/register', (req, res) => {
  const form = new multiparty.Form();

  form.parse(req, (err, fields, files) => {
    if (err) {
      return res.status(500).render('register', {
        error: 'Failed to parse the form. Please try again.',
      });
    }

    // Extract text fields (multiparty wraps values in arrays)
    const name = fields.name && fields.name[0];
    const email = fields.email && fields.email[0];
    const course = fields.course && fields.course[0];

    // check that a file was uploaded
    const uploadedFile = files.profilePicture && files.profilePicture[0];
    if (!uploadedFile || uploadedFile.size === 0) {
      return res.status(400).render('register', {
        error: 'Please upload a profile picture.',
        name,
        email,
        course,
      });
    }

    // Check that the file is an image
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(uploadedFile.headers['content-type'])) {
      return res.status(400).render('register', {
        error: 'Only .jpg, .jpeg, and .png image files are allowed.',
        name,
        email,
        course,
      });
    }

    // destinate filename using the original name
    const originalName = path.basename(uploadedFile.originalFilename);
    const destPath = path.join(uploadsDir, originalName);

    // Move the temp file to ./public/uploads.
    function moveFile(src, dest, cb) {
      fs.rename(src, dest, cb);
    }

    moveFile(uploadedFile.path, destPath, (moveErr) => {
      if (moveErr) {
        console.error('[upload] moveFile error:', moveErr);
        return res.status(500).render('register', {
          error: 'Failed to save the uploaded file. Please try again.',
          name,
          email,
          course,
        });
      }

      // Render the profile view with user data
      res.render('profile', {
        name,
        email,
        course,
        imagePath: `/uploads/${originalName}`,
      });
    });
  });
});

// Redirect root to /register
app.get('/', (req, res) => {
  res.redirect('/register');
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
