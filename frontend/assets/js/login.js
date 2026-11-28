document.addEventListener('DOMContentLoaded', () => {
  // Jika token sudah aktif, langsung arahkan ke dashboard
  if (GbkApi.getToken()) {
    window.location.replace('/pages/dashboard.html');
    return;
  }

  // Toggle Lihat/Sembunyikan Kata Sandi
  const toggleBtn = document.getElementById('btnTogglePassword');
  const passInput = document.getElementById('loginPassword');
  if (toggleBtn && passInput) {
    toggleBtn.addEventListener('click', () => {
      const isPwd = passInput.type === 'password';
      passInput.type = isPwd ? 'text' : 'password';
      toggleBtn.innerHTML = isPwd ? '<i class="fa-solid fa-eye-slash"></i>' : '<i class="fa-solid fa-eye"></i>';
    });
  }

  // Submit Form Login
  const loginForm = document.getElementById('formLoginGbk');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btnSubmit = document.getElementById('btnSubmitLogin');
      const identifier = document.getElementById('loginIdentifier').value.trim();
      const password = document.getElementById('loginPassword').value;

      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Memverifikasi...';

      try {
        const res = await GbkApi.request('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier, password }),
        });

        GbkApi.saveSession(res.token, res.user);

        await Swal.fire({
          icon: 'success',
          title: 'Selamat Datang',
          text: res.user.full_name + ' (' + res.user.roleName + ')',
          timer: 1300,
          showConfirmButton: false,
        });

        window.location.replace('/pages/dashboard.html');
      } catch (err) {
        Swal.fire({
          icon: 'error',
          title: 'Autentikasi Gagal',
          text: err.message,
          confirmButtonColor: '#7b1113',
        });
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<i class="fa-solid fa-right-to-bracket me-2"></i>Masuk ke Sistem';
      }
    });
  }

  // Submit Form Lupa Password
  const forgotForm = document.getElementById('formForgotPassword');
  if (forgotForm) {
    forgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('forgotEmail').value.trim();
      try {
        const res = await GbkApi.request('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        let infoText = res.message;
        if (res.devResetToken) {
          document.getElementById('resetTokenInput').value = res.devResetToken;
          infoText += ' Token mode pengembangan telah otomatis diisi pada formulir Reset Kata Sandi.';
        }
        Swal.fire({ icon: 'info', title: 'Permintaan Terkirim', text: infoText, confirmButtonColor: '#7b1113' });
      } catch (err) {
        Swal.fire({ icon: 'error', title: 'Gagal', text: err.message, confirmButtonColor: '#7b1113' });
      }
    });
  }

  // Submit Form Reset Password dengan Token
  const resetForm = document.getElementById('formResetPassword');
  if (resetForm) {
    resetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const token = document.getElementById('resetTokenInput').value.trim();
      const newPassword = document.getElementById('resetNewPassword').value;
      try {
        const res = await GbkApi.request('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ token, newPassword }),
        });
        bootstrap.Modal.getInstance(document.getElementById('modalForgotPassword'))?.hide();
        Swal.fire({ icon: 'success', title: 'Berhasil', text: res.message, confirmButtonColor: '#7b1113' });
      } catch (err) {
        Swal.fire({ icon: 'error', title: 'Reset Gagal', text: err.message, confirmButtonColor: '#7b1113' });
      }
    });
  }
});
