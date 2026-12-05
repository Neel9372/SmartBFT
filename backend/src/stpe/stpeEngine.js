import { v4 as uuidv4 } from 'uuid';

class SmartTransactionProtectionEngine {
  constructor() {
    this.enabled = true; // STPE active by default
    this.maxQueueSize = 50; // Maximum allowed pending queue capacity
    this.rateLimitPerSecond = 5; // Max transactions/sec allowed per client
    this.burstThreshold = 10; // Requests within 1 second considered burst attack
    this.queueTimeoutMs = 15000; // 15 seconds max queue wait time

    // In-memory bounded queue
    this.queue = [];
    this.isProcessing = false;
    this.concurrencyLimit = 5; // Process up to 5 blockchain transactions concurrently
    this.activeWorkers = 0;

    // Rate limiting tracking: Map<clientId, { timestamps: number[] }>
    this.clientRequestMap = new Map();

    // Security & Audit Logs (retains last 500 events)
    this.securityLogs = [];

    // Real-time Metrics & Time-Series History
    this.metrics = {
      totalRequests: 0,
      acceptedRequests: 0,
      rejectedRequests: 0,
      currentQueueLength: 0,
      activeWorkers: 0,
      currentTps: 0,
      averageLatencyMs: 0,
      p95LatencyMs: 0,
      recentLatencies: [], // rolling array of last 50 latencies
      timeSeries: [], // rolling 1-minute historical datapoints for Recharts
    };

    // Metrics calculation interval (updates every 1 second)
    this.recentTxTimestamps = [];
    this.startMetricsTimer();
  }

  // 1. Enable / Disable STPE
  setEnabled(status) {
    this.enabled = Boolean(status);
    this.logEvent({
      clientId: 'SYSTEM_ADMIN',
      type: 'STPE_CONFIG',
      status: this.enabled ? 'ENABLED' : 'DISABLED',
      reason: `STPE protection has been ${this.enabled ? 'enabled' : 'disabled'}`,
    });
    return this.enabled;
  }

  // 2. Update Configuration
  updateConfig(config) {
    if (config.maxQueueSize !== undefined) this.maxQueueSize = Math.max(1, Number(config.maxQueueSize));
    if (config.rateLimitPerSecond !== undefined) this.rateLimitPerSecond = Math.max(1, Number(config.rateLimitPerSecond));
    if (config.burstThreshold !== undefined) this.burstThreshold = Math.max(2, Number(config.burstThreshold));
    if (config.queueTimeoutMs !== undefined) this.queueTimeoutMs = Math.max(1000, Number(config.queueTimeoutMs));

    this.logEvent({
      clientId: 'SYSTEM_ADMIN',
      type: 'STPE_CONFIG_UPDATE',
      status: 'UPDATED',
      reason: `Config updated: maxQueue=${this.maxQueueSize}, rateLimit=${this.rateLimitPerSecond}/s, burstThreshold=${this.burstThreshold}`,
    });

    return this.getConfig();
  }

  getConfig() {
    return {
      enabled: this.enabled,
      maxQueueSize: this.maxQueueSize,
      rateLimitPerSecond: this.rateLimitPerSecond,
      burstThreshold: this.burstThreshold,
      queueTimeoutMs: this.queueTimeoutMs,
    };
  }

  // 3. Security Event Logging
  logEvent({ clientId, type, status, reason, latency = 0, details = {} }) {
    const logEntry = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      clientId: clientId || 'anonymous',
      type, // 'TRANSACTION', 'RATE_LIMIT', 'QUEUE_OVERFLOW', 'BURST_ATTACK', 'STPE_CONFIG'
      status, // 'ACCEPTED', 'BLOCKED', 'QUEUED', 'WARNING', 'SUCCESS', 'FAILED'
      reason: reason || 'Normal operation',
      latency: Math.round(latency),
      details,
    };

    this.securityLogs.unshift(logEntry);
    if (this.securityLogs.length > 500) {
      this.securityLogs.pop();
    }
  }

  // 4. Rate Limiting & Anomaly Detection Check
  checkRateLimit(clientId) {
    const now = Date.now();
    let clientRecord = this.clientRequestMap.get(clientId);

    if (!clientRecord) {
      clientRecord = { timestamps: [], attemptTimestamps: [] };
      this.clientRequestMap.set(clientId, clientRecord);
    }

    // Track all incoming attempts in the last 1 second for burst detection
    clientRecord.attemptTimestamps = clientRecord.attemptTimestamps.filter((ts) => now - ts < 1000);
    clientRecord.attemptTimestamps.push(now);

    const attemptRate = clientRecord.attemptTimestamps.length;

    // Check for Burst Flooding Anomaly
    if (attemptRate > this.burstThreshold) {
      this.logEvent({
        clientId,
        type: 'BURST_ATTACK',
        status: 'WARNING',
        reason: `Abnormal burst detected: ${attemptRate} req/s exceeds threshold (${this.burstThreshold})`,
      });
    }

    // Sliding window of allowed requests in the last 1 second
    clientRecord.timestamps = clientRecord.timestamps.filter((ts) => now - ts < 1000);

    // Rate limit check (only record timestamp if request is allowed)
    if (clientRecord.timestamps.length >= this.rateLimitPerSecond) {
      return {
        allowed: false,
        reason: `Rate limit exceeded (${attemptRate} req/s > ${this.rateLimitPerSecond}/s)`,
        count: attemptRate,
      };
    }

    clientRecord.timestamps.push(now);
    return { allowed: true, count: clientRecord.timestamps.length };
  }

  // 5. Main Interceptor: Handles incoming transaction execution with STPE
  async executeProtectedTransaction(clientId, txFunction) {
    const startTime = Date.now();
    this.metrics.totalRequests++;

    // --- Scenario A: STPE Protection Disabled ---
    if (!this.enabled) {
      try {
        this.metrics.acceptedRequests++;
        this.recentTxTimestamps.push(Date.now());
        const result = await txFunction();
        const latency = Date.now() - startTime;
        this.recordLatency(latency);
        this.logEvent({
          clientId,
          type: 'TRANSACTION',
          status: 'SUCCESS',
          reason: 'Processed directly (STPE Disabled)',
          latency,
        });
        return { success: true, data: result, latency };
      } catch (err) {
        const latency = Date.now() - startTime;
        this.recordLatency(latency);
        const detailMsg = Array.isArray(err.details) && err.details.length > 0
          ? ` (${err.details.map((d) => `${d.mspId || d.address}: ${d.message}`).join('; ')})`
          : '';
        this.logEvent({
          clientId,
          type: 'TRANSACTION',
          status: 'FAILED',
          reason: `${err.message || 'Blockchain Execution Error'}${detailMsg}`,
          latency,
        });
        throw err;
      }
    }

    // --- Scenario B: STPE Protection Enabled ---

    // Step 1: Rate Limiting Inspection
    const rateCheck = this.checkRateLimit(clientId);
    if (!rateCheck.allowed) {
      this.metrics.rejectedRequests++;
      const latency = Date.now() - startTime;
      this.logEvent({
        clientId,
        type: 'RATE_LIMIT',
        status: 'BLOCKED',
        reason: rateCheck.reason,
        latency,
      });
      const error = new Error(`[STPE Rate Limiter] Request rejected: ${rateCheck.reason}`);
      error.statusCode = 429;
      error.isStpeBlocked = true;
      throw error;
    }

    // Step 2: Bounded Queue Capacity Inspection
    if (this.queue.length >= this.maxQueueSize) {
      this.metrics.rejectedRequests++;
      const latency = Date.now() - startTime;
      this.logEvent({
        clientId,
        type: 'QUEUE_OVERFLOW',
        status: 'BLOCKED',
        reason: `Request rejected: Bounded queue is full (${this.queue.length}/${this.maxQueueSize})`,
        latency,
      });
      const error = new Error(`[STPE Queue] Request rejected: Transaction queue full (${this.queue.length}/${this.maxQueueSize})`);
      error.statusCode = 503;
      error.isStpeBlocked = true;
      throw error;
    }

    // Step 3: Enqueue Transaction
    return new Promise((resolve, reject) => {
      const queueItem = {
        id: uuidv4(),
        clientId,
        txFunction,
        startTime,
        resolve,
        reject,
        timeoutHandle: setTimeout(() => {
          this.removeFromQueue(queueItem.id);
          this.metrics.rejectedRequests++;
          const latency = Date.now() - startTime;
          this.logEvent({
            clientId,
            type: 'QUEUE_TIMEOUT',
            status: 'BLOCKED',
            reason: `Transaction expired in STPE queue after ${this.queueTimeoutMs}ms`,
            latency,
          });
          const timeoutErr = new Error(`[STPE Queue] Transaction timed out in queue`);
          timeoutErr.statusCode = 504;
          reject(timeoutErr);
        }, this.queueTimeoutMs),
      };

      this.queue.push(queueItem);
      this.metrics.currentQueueLength = this.queue.length;
      this.processQueue();
    });
  }

  // 6. Queue Processing Worker Loop
  processQueue() {
    while (this.activeWorkers < this.concurrencyLimit && this.queue.length > 0) {
      const item = this.queue.shift();
      if (!item) break;
      this.runWorker(item);
    }
  }

  async runWorker(item) {
    clearTimeout(item.timeoutHandle);
    this.activeWorkers++;
    this.metrics.activeWorkers = this.activeWorkers;
    this.metrics.currentQueueLength = this.queue.length;

    try {
      this.metrics.acceptedRequests++;
      this.recentTxTimestamps.push(Date.now());
      const result = await item.txFunction();
      const latency = Date.now() - item.startTime;
      this.recordLatency(latency);

      this.logEvent({
        clientId: item.clientId,
        type: 'TRANSACTION',
        status: 'SUCCESS',
        reason: 'Executed via STPE Bounded Queue',
        latency,
      });

      item.resolve({ success: true, data: result, latency });
    } catch (err) {
      const latency = Date.now() - item.startTime;
      this.recordLatency(latency);
      const detailMsg = Array.isArray(err.details) && err.details.length > 0
        ? ` (${err.details.map((d) => `${d.mspId || d.address}: ${d.message}`).join('; ')})`
        : '';

      this.logEvent({
        clientId: item.clientId,
        type: 'TRANSACTION',
        status: 'FAILED',
        reason: `${err.message || 'Blockchain Execution Error'}${detailMsg}`,
        latency,
      });

      item.reject(err);
    } finally {
      this.activeWorkers--;
      this.metrics.activeWorkers = this.activeWorkers;
      this.metrics.currentQueueLength = this.queue.length;
      // Continue processing next in line
      setImmediate(() => this.processQueue());
    }
  }

  removeFromQueue(id) {
    const index = this.queue.findIndex((i) => i.id === id);
    if (index !== -1) {
      this.queue.splice(index, 1);
      this.metrics.currentQueueLength = this.queue.length;
    }
  }

  recordLatency(latency) {
    this.metrics.recentLatencies.push(latency);
    if (this.metrics.recentLatencies.length > 50) {
      this.metrics.recentLatencies.shift();
    }

    // Calculate Average & 95th percentile
    const sorted = [...this.metrics.recentLatencies].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    this.metrics.averageLatencyMs = Math.round(sum / sorted.length) || 0;
    const p95Index = Math.floor(sorted.length * 0.95);
    this.metrics.p95LatencyMs = sorted[p95Index] || 0;
  }

  startMetricsTimer() {
    this.metricsTimer = setInterval(() => {
      const now = Date.now();
      // Calculate current TPS (transactions in last 2 seconds / 2)
      this.recentTxTimestamps = this.recentTxTimestamps.filter((ts) => now - ts < 2000);
      this.metrics.currentTps = Number((this.recentTxTimestamps.length / 2).toFixed(1));

      // Append to historical TimeSeries for charts (keep last 30 datapoints = 30 seconds)
      const timeLabel = new Date().toLocaleTimeString();
      this.metrics.timeSeries.push({
        time: timeLabel,
        tps: this.metrics.currentTps,
        queueLength: this.queue.length,
        latency: this.metrics.averageLatencyMs,
        accepted: this.metrics.acceptedRequests,
        rejected: this.metrics.rejectedRequests,
      });

      if (this.metrics.timeSeries.length > 30) {
        this.metrics.timeSeries.shift();
      }
    }, 1000);
  }

  resetMetrics() {
    this.metrics.totalRequests = 0;
    this.metrics.acceptedRequests = 0;
    this.metrics.rejectedRequests = 0;
    this.metrics.recentLatencies = [];
    this.metrics.averageLatencyMs = 0;
    this.metrics.p95LatencyMs = 0;
    this.metrics.timeSeries = [];
    this.securityLogs = [];
    this.logEvent({
      clientId: 'SYSTEM_ADMIN',
      type: 'METRICS_RESET',
      status: 'SUCCESS',
      reason: 'Metrics and security logs reset',
    });
    return this.getMetrics();
  }

  getMetrics() {
    return {
      enabled: this.enabled,
      config: this.getConfig(),
      totalRequests: this.metrics.totalRequests,
      acceptedRequests: this.metrics.acceptedRequests,
      rejectedRequests: this.metrics.rejectedRequests,
      queueLength: this.queue.length,
      currentTps: this.metrics.currentTps,
      averageLatencyMs: this.metrics.averageLatencyMs,
      p95LatencyMs: this.metrics.p95LatencyMs,
      timeSeries: this.metrics.timeSeries,
    };
  }

  getLogs(limit = 50) {
    return this.securityLogs.slice(0, limit);
  }
}

// Export singleton instance
export const stpe = new SmartTransactionProtectionEngine();
