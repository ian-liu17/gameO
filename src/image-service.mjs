import sharpService from 'astro/assets/services/sharp';

const limit = 200_000;

export default {
	...sharpService,
	async transform(input, options, config, logger) {
		const encode = (settings) => sharpService.transform(input, settings, config, logger);
		let result = await encode(options);
		if (options.format !== 'webp') return result;

		// Always retry from the original to avoid repeated lossy compression.
		let width = options.width || 2048;
		let height = options.height;
		while (result.data.byteLength >= limit) {
			const scale = Math.min(0.9, Math.sqrt(limit / result.data.byteLength));
			width = Math.max(1, Math.floor(width * scale));
			if (height) height = Math.max(1, Math.floor(height * scale));
			result = await encode({ ...options, width, height, quality: 75 });
			if (width === 1) break;
		}
		if (result.format !== 'webp' || result.data.byteLength >= limit) {
			throw new Error(`Cannot convert ${options.src} to WebP under 200 KB.`);
		}
		return result;
	},
};
