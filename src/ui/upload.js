// Pick a local file and return it as a data: URI (embedded in the project — works offline and in exports).
const MAX_WARN = 1.5 * 1024 * 1024;

export function pickDataUrl(accept) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.addEventListener("change", () => {
      const file = input.files && input.files[0];
      if (!file) return resolve(null);
      if (file.size > MAX_WARN && !confirm(`El archivo pesa ${(file.size / 1048576).toFixed(1)} MB y se incrustará en el proyecto. ¿Continuar?`)) return resolve(null);
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => resolve(null);
      r.readAsDataURL(file);
    });
    input.click();
  });
}
