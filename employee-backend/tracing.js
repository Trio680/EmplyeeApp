'use strict';

const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');

// ✅ Create trace exporter pointing to OTel Collector
const traceExporter = new OTLPTraceExporter({
  url: 'http://localhost:4318/v1/traces',  // ✅ Send to OTel Collector HTTP endpoint
  headers: {},
});

// ✅ Define resource
const resource = new Resource({
  [SemanticResourceAttributes.SERVICE_NAME]: 'employee-backend-service',
  [SemanticResourceAttributes.SERVICE_NAMESPACE]: 'employee-app',
  [SemanticResourceAttributes.SERVICE_VERSION]: '1.0.0',
});

// ✅ Create and configure OpenTelemetry SDK
const sdk = new NodeSDK({
  resource,
  traceExporter,
  instrumentations: [getNodeAutoInstrumentations()],
});

// ✅ Start SDK
sdk.start();
console.log('✅ OpenTelemetry tracing started successfully');

// ✅ Handle shutdown gracefully
process.on('SIGTERM', async () => {
  await sdk.shutdown();
  console.log('🛑 Tracing terminated');
  process.exit(0);
});