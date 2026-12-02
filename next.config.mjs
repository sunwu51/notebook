import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/** @type {import('next').NextConfig} */
const nextConfig = {
    webpack(config, { webpack }) {
        // Next also compiles client component imports for the server graph.
        config.resolve.alias['unkernel$'] = require.resolve('unkernel/web');
        config.module.rules.push({
            test: /[/\\]unkernel-linux-react[/\\]dist-lib[/\\]TerminalView\.js$/,
            enforce: 'pre',
            use: require.resolve('./scripts/unkernel-terminal-loader.cjs'),
        }, {
            test: /[/\\]unkernel-linux-react[/\\]dist-lib[/\\]PortsPanel\.js$/,
            enforce: 'pre',
            use: require.resolve('./scripts/unkernel-ports-loader.cjs'),
        }, {
            test: /[/\\]unkernel-linux-react[/\\]dist-lib[/\\]controller\.js$/,
            enforce: 'pre',
            use: require.resolve('./scripts/unkernel-controller-loader.cjs'),
        });
        // virgl is shipped as a prebuilt ES module. Next 14's asset minifier parses it as a script.
        config.plugins.push({
            apply(compiler) {
                compiler.hooks.thisCompilation.tap('UnkernelAssets', (compilation) => {
                    compilation.hooks.processAssets.tap({
                        name: 'UnkernelAssets',
                        stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE - 1,
                    }, () => {
                        for (const asset of compilation.getAssets()) {
                            if (asset.info.sourceFilename?.endsWith('/unkernel/dist/virgl.mjs')) {
                                compilation.updateAsset(asset.name, asset.source, { minimized: true });
                            }
                        }
                    });
                });
            },
        });
        return config;
    },
    redirects: () => {
        return [
            {
              source: '/blog/:month/:slug.html',
              destination: '/blog/:month/:slug',
              permanent: true,
            },
            {
                source: '/blog/:month/:slug.md',
                destination: '/blog/:month/:slug',
                permanent: true,
            },
            {
                source: '/blog/:month/:slug.mdx',
                destination: '/blog/:month/:slug',
                permanent: true,
            },
        ]
    }
}

export default nextConfig
