// An unavailable tower should never interrupt the home page.
fetch('/arcade/coast.php?game=tower&height=1', { credentials: 'omit' })
  .then((response) => response.json())
  .then(({ height }) => {
    if (Number.isSafeInteger(height) && height >= 0) {
      const count = document.getElementById('tower-height');
      count.textContent = height.toLocaleString('en-US');
      if (height === 1) count.nextElementSibling.textContent = 'tower floor';
    }
  })
  .catch(() => {});
