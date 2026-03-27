const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const { SmartAPI } = require('smartapi-javascript');
const OTPAuth = require('otpauth'); 
const axios = require('axios'); 

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Database Connection
const db = mysql.createPool({
    host: '127.0.0.1',
    user: 'root',
    password: 'Dhruv',  
    database: 'algodealer',
    port: 3307,     
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('❌ Database Connection Failed:', err.message);
    } else {
        console.log('✅ Database Connected Successfully on Port 3307');
        connection.release();
    }
});

// ==========================================
// LIVE TOKEN MASTER FETCHER
// ==========================================
let tokenMaster = [];

async function fetchTokenMaster() {
    try {
        console.log("📥 Downloading Angel One Token Master (Please wait)...");
        const res = await axios.get('https://margincalculator.angelbroking.com/OpenAPI_File/files/OpenAPIScripMaster.json');
        tokenMaster = res.data;
        console.log(`✅ Token Master Downloaded! Total Instruments: ${tokenMaster.length}`);
    } catch (e) {
        console.error("❌ Token Master Download Failed:", e.message);
    }
}

// Fetch tokens immediately on server startup
fetchTokenMaster();

// ==========================================
// API ROUTES
// ==========================================

// 1. SIGNUP API
app.post('/api/signup', (req, res) => {
    const { user, fname, lname, mobile, email, password } = req.body;

    if (!user || !fname || !lname || !mobile || !email || !password) {
        return res.status(400).json({ success: false, message: 'All fields are required!' });
    }

    const checkQuery = 'SELECT * FROM users WHERE email = ? OR mobile = ? OR username = ?';
    db.query(checkQuery, [email, mobile, user], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        if (results.length > 0) return res.status(400).json({ success: false, message: 'User already exists!' });

        const insertQuery = 'INSERT INTO users (username, fname, lname, mobile, email, password) VALUES (?, ?, ?, ?, ?, ?)';
        db.query(insertQuery, [user, fname, lname, mobile, email, password], (err, result) => {
            if (err) return res.status(500).json({ success: false, message: 'Error creating account' });
            res.json({ success: true, message: 'Account Created Successfully!' });
        });
    });
});

// 2. LOGIN API
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        if (results.length === 0) return res.status(401).json({ success: false, message: 'User not found!' });

        const user = results[0];
        if (password === user.password) {
            res.json({
                success: true,
                message: 'Login Successful',
                user: {
                    id: user.id,
                    name: `${user.fname} ${user.lname}`,
                    email: user.email,
                    username: user.username
                }
            });
        } else {
            res.status(401).json({ success: false, message: 'Incorrect Password!' });
        }
    });
});

// 3. ADD BROKER API
app.post('/api/add-broker', (req, res) => {
    const { 
        client, broker, userid, password, totp_key, 
        api_key, api_secret, access_token, 
        field_1, field_2, field_3 
    } = req.body;

    if (!client || !broker || !password || !totp_key) {
        return res.status(400).json({ success: false, message: 'Required credentials missing!' });
    }

    const sql = `INSERT INTO broker 
    (client, broker, userid, password, totp_key, api_key, api_secret, access_token, field_1, field_2, field_3) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE 
    userid=VALUES(userid), password=VALUES(password), totp_key=VALUES(totp_key), 
    api_key=VALUES(api_key), api_secret=VALUES(api_secret), access_token=VALUES(access_token)`;

    const values = [
        client, broker, userid, password, totp_key, 
        api_key, api_secret, access_token, 
        field_1, field_2, field_3
    ];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error("Broker Add Error:", err);
            return res.status(500).json({ success: false, message: 'Database Error' });
        }
        res.json({ success: true, message: 'Broker Configuration Saved Successfully!' });
    });
});

// 4. ANGEL ONE LOGIN API
app.post('/api/angel-login', (req, res) => {
    const { client_code } = req.body;
    const sql = "SELECT * FROM broker WHERE client = ? AND broker = 'angel'";
    
    db.query(sql, [client_code], async (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        if (results.length === 0) return res.status(404).json({ success: false, message: 'Broker not found! Please setup credentials first.' });

        const creds = results[0];

        try {
            const smart_api = new SmartAPI({ api_key: creds.api_key });

            // Clean TOTP key
            const cleanSecret = creds.totp_key.replace(/\s+/g, '').toUpperCase();
            
            let totpAuth = new OTPAuth.TOTP({
                issuer: 'AngelOne',
                label: 'Trader',
                algorithm: 'SHA1',
                digits: 6,
                period: 30,
                secret: cleanSecret
            });

            const totp_code = totpAuth.generate();
            
            const data = await smart_api.generateSession(creds.userid, creds.password, totp_code);

            if (data.status === false) {
                return res.status(401).json({ success: false, message: data.message || 'Angel One Login Failed' });
            }

            // Store Token in Database
            const jwtToken = data.data.jwtToken;
            const updateSql = "UPDATE broker SET access_token = ?, token_date = NOW(), active = 1 WHERE id = ?";
            db.query(updateSql, [jwtToken, creds.id]);

            res.json({
                success: true,
                message: 'Angel One Connected Successfully!',
                data: { user: creds.client, broker_id: creds.userid, token: jwtToken }
            });

        } catch (error) {
            console.error("Angel Login Error:", error);
            res.status(500).json({ success: false, message: 'Failed to connect with Angel One.' });
        }
    });
});

// 5. GET BROKERS API 
app.get('/api/get-brokers', (req, res) => {
    const sql = "SELECT id, broker, client, userid, active FROM broker";
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, data: results });
    });
});

// 6. DELETE BROKER API
app.delete('/api/delete-broker/:id', (req, res) => {
    db.query('DELETE FROM broker WHERE id = ?', [req.params.id], (err, result) => {
        if (err) {
            console.error("Delete Broker Error:", err);
            return res.status(500).json({ success: false, message: 'Database Error' });
        }
        res.json({ success: true, message: 'Broker Removed Successfully!' });
    });
});

// 7. ADD STRATEGY API
app.post('/api/add-strategy', (req, res) => {
    const data = req.body;

    const sql = `INSERT INTO strategy (
        strategy_name, \`index\`, start_time, end_time, strike_type, product_type, 
        strategy_show_name, min_capital, avg_drawdown, risk_reward_ratio, win_perc, 
        sharp_ratio, description, key_features, risk_management, avg_return, qty_lot, short_name, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`;

    const values = [
        data.strategy_name, data.index, data.start_time, data.end_time, data.strike_type, data.product_type,
        data.strategy_show_name, data.min_capital, data.avg_drawdown, data.risk_reward_ratio, data.win_perc,
        data.sharp_ratio || null, data.description, data.key_features, data.risk_management, data.avg_return, data.qty_lot, data.short_name || null
    ];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error("Strategy Save Error:", err);
            return res.status(500).json({ success: false, message: 'Database Error' });
        }
        res.json({ success: true, message: 'Strategy Deployed Successfully!' });
    });
});

// 8. GET STRATEGIES API
app.get('/api/get-strategies', (req, res) => {
    db.query('SELECT * FROM strategy ORDER BY id DESC', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, data: results });
    });
});

// 9. DELETE STRATEGY API
app.delete('/api/delete-strategy/:id', (req, res) => {
    const strategyId = req.params.id;

    const sql = 'DELETE FROM strategy WHERE id = ?';
    db.query(sql, [strategyId], (err, result) => {
        if (err) {
            console.error("Delete Error:", err);
            return res.status(500).json({ success: false, message: 'Database Error' });
        }
        res.json({ success: true, message: 'Strategy Deleted Successfully!' });
    });
});

// 10. PLACE DYNAMIC REAL ORDER API (Includes Order Logging)
app.post('/api/place-order', async (req, res) => {
    const { strategyId, action } = req.body; 

    try {
        const [stratResults] = await db.promise().query('SELECT * FROM strategy WHERE id = ?', [strategyId]);
        if (stratResults.length === 0) return res.status(404).json({ success: false, message: 'Strategy not found' });
        const strategy = stratResults[0];

        const [brokerResults] = await db.promise().query("SELECT * FROM broker WHERE broker = 'angel' AND active = 1 LIMIT 1");
        if (brokerResults.length === 0) return res.status(404).json({ success: false, message: 'No Active Angel account found.' });
        const broker = brokerResults[0];

        const smart_api = new SmartAPI({ api_key: broker.api_key });
        const cleanSecret = broker.totp_key.replace(/\s+/g, '').toUpperCase();
        let totpAuth = new OTPAuth.TOTP({ issuer: 'AngelOne', label: 'Trader', algorithm: 'SHA1', digits: 6, period: 30, secret: cleanSecret });
        await smart_api.generateSession(broker.userid, broker.password, totpAuth.generate());

        // Dynamic Order Configuration
        let exchangeType = "NSE";
        let finalSymbol = "RELIANCE-EQ"; 
        let finalToken = "2885";
        let currentPrice = 0; 

        // Set up F&O details for indices
        if (strategy.index === 'BANKNIFTY' || strategy.index === 'NIFTY') {
            exchangeType = "NFO"; 
            
            const spotToken = strategy.index === 'BANKNIFTY' ? "26009" : "26000"; 
            const ltpRes = await smart_api.getLTPData("NSE", strategy.index, spotToken);
            currentPrice = ltpRes.data.ltp;
            
            const roundValue = strategy.index === 'BANKNIFTY' ? 100 : 50;
            const atmStrike = Math.round(currentPrice / roundValue) * roundValue;
            
            const optType = action === 'BUY' ? 'CE' : 'PE'; 

            const optionsList = tokenMaster.filter(item => 
                item.name === strategy.index && 
                item.exch_seg === "NFO" && 
                item.instrumenttype === "OPTIDX" &&
                parseFloat(item.strike) === (atmStrike * 100) && 
                item.symbol.endsWith(optType) 
            );

            if (optionsList.length > 0) {
                optionsList.sort((a, b) => new Date(a.expiry) - new Date(b.expiry));
                const selectedOption = optionsList[0]; 
                finalSymbol = selectedOption.symbol;
                finalToken = selectedOption.token;
            } else {
                return res.status(400).json({ success: false, message: 'Could not find Option Token for this strike.' });
            }
        }

        const orderParams = {
            "variety": "NORMAL", 
            "tradingsymbol": finalSymbol,          
            "symboltoken": finalToken,             
            "transactiontype": action,              
            "exchange": exchangeType,              
            "ordertype": "MARKET",
            "producttype": strategy.product_type,  
            "duration": "DAY",
            "quantity": strategy.qty_lot.toString() 
        };

        // Transmit order to Angel One
        const orderResponse = await smart_api.placeOrder(orderParams);

        // Save order details to the local database log
        const currentTime = new Date().toLocaleTimeString('en-GB', { hour12: false }); 
        const orderStatus = orderResponse.status ? 'Executed' : 'Rejected';
        const rejectReason = orderResponse.status ? null : (orderResponse.message || 'Margin Shortfall / Rejected');
        const orderId = orderResponse.status ? orderResponse.data.orderid : `FAIL-${Date.now()}`;

        const logSql = `INSERT INTO order_log (order_id, time, symbol, type, qty, price, status, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
        await db.promise().query(logSql, [orderId, currentTime, finalSymbol, action, strategy.qty_lot, currentPrice, orderStatus, rejectReason]);

        // Send response back to the client UI
        if (orderResponse.status) {
            res.json({ success: true, message: `Order Placed! ID: ${orderResponse.data.orderid}`, orderId: orderResponse.data.orderid });
        } else {
            console.error("❌ Order Failed:", orderResponse.message);
            res.status(400).json({ success: false, message: orderResponse.message || 'Order Rejected by Broker' });
        }

    } catch (error) {
        console.error("💥 Critical Order Error:", error);
        res.status(500).json({ success: false, message: 'Server failed to place order.' });
    }
});

// 11. GET ORDER BOOK API 
app.get('/api/get-orders', (req, res) => {
    // Order by ID DESC to show the latest orders at the top of the table
    db.query('SELECT * FROM order_log ORDER BY id DESC', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, data: results });
    });
});

// 12. LIVE DASHBOARD DATA API 
app.post('/api/dashboard', async (req, res) => {
    const startTime = Date.now();
    try {const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const { SmartAPI } = require('smartapi-javascript');
const OTPAuth = require('otpauth'); 
const axios = require('axios'); 

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Database Connection
const db = mysql.createPool({
    host: '127.0.0.1',
    user: 'root',
    password: 'Dhruv',  
    database: 'algodealer',
    port: 3307,     
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('❌ Database Connection Failed:', err.message);
    } else {
        console.log('✅ Database Connected Successfully on Port 3307');
        connection.release();
    }
});

// ==========================================
// LIVE TOKEN MASTER FETCHER
// ==========================================
let tokenMaster = [];

async function fetchTokenMaster() {
    try {
        console.log("📥 Downloading Angel One Token Master (Please wait)...");
        const res = await axios.get('https://margincalculator.angelbroking.com/OpenAPI_File/files/OpenAPIScripMaster.json');
        tokenMaster = res.data;
        console.log(`✅ Token Master Downloaded! Total Instruments: ${tokenMaster.length}`);
    } catch (e) {
        console.error("❌ Token Master Download Failed:", e.message);
    }
}

fetchTokenMaster();

// ==========================================
// API ROUTES
// ==========================================

// 1. SIGNUP API
app.post('/api/signup', (req, res) => {
    const { user, fname, lname, mobile, email, password } = req.body;
    if (!user || !fname || !lname || !mobile || !email || !password) {
        return res.status(400).json({ success: false, message: 'All fields are required!' });
    }
    const checkQuery = 'SELECT * FROM users WHERE email = ? OR mobile = ? OR username = ?';
    db.query(checkQuery, [email, mobile, user], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        if (results.length > 0) return res.status(400).json({ success: false, message: 'User already exists!' });
        const insertQuery = 'INSERT INTO users (username, fname, lname, mobile, email, password) VALUES (?, ?, ?, ?, ?, ?)';
        db.query(insertQuery, [user, fname, lname, mobile, email, password], (err, result) => {
            if (err) return res.status(500).json({ success: false, message: 'Error creating account' });
            res.json({ success: true, message: 'Account Created Successfully!' });
        });
    });
});

// 2. LOGIN API
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.query('SELECT * FROM users WHERE email = ?', [email], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        if (results.length === 0) return res.status(401).json({ success: false, message: 'User not found!' });
        const user = results[0];
        if (password === user.password) {
            res.json({
                success: true,
                message: 'Login Successful',
                user: { id: user.id, name: `${user.fname} ${user.lname}`, email: user.email, username: user.username }
            });
        } else {
            res.status(401).json({ success: false, message: 'Incorrect Password!' });
        }
    });
});

// 3. ADD BROKER API
app.post('/api/add-broker', (req, res) => {
    const { client, broker, userid, password, totp_key, api_key, api_secret, access_token, field_1, field_2, field_3 } = req.body;
    if (!client || !broker || !password || !totp_key) {
        return res.status(400).json({ success: false, message: 'Required credentials missing!' });
    }
    const sql = `INSERT INTO broker (client, broker, userid, password, totp_key, api_key, api_secret, access_token, field_1, field_2, field_3) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE userid=VALUES(userid), password=VALUES(password), totp_key=VALUES(totp_key), api_key=VALUES(api_key), api_secret=VALUES(api_secret), access_token=VALUES(access_token)`;
    const values = [client, broker, userid, password, totp_key, api_key, api_secret, access_token, field_1, field_2, field_3];
    db.query(sql, values, (err, result) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, message: 'Broker Configuration Saved Successfully!' });
    });
});

// 4. ANGEL ONE LOGIN API
app.post('/api/angel-login', (req, res) => {
    const { client_code } = req.body;
    const sql = "SELECT * FROM broker WHERE client = ? AND broker = 'angel'";
    db.query(sql, [client_code], async (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        if (results.length === 0) return res.status(404).json({ success: false, message: 'Broker not found!' });
        const creds = results[0];
        try {
            const smart_api = new SmartAPI({ api_key: creds.api_key });
            const cleanSecret = creds.totp_key.replace(/\s+/g, '').toUpperCase();
            let totpAuth = new OTPAuth.TOTP({ issuer: 'AngelOne', label: 'Trader', algorithm: 'SHA1', digits: 6, period: 30, secret: cleanSecret });
            const data = await smart_api.generateSession(creds.userid, creds.password, totpAuth.generate());
            if (data.status === false) return res.status(401).json({ success: false, message: data.message });
            const jwtToken = data.data.jwtToken;
            db.query("UPDATE broker SET access_token = ?, token_date = NOW(), active = 1 WHERE id = ?", [jwtToken, creds.id]);
            res.json({ success: true, message: 'Connected Successfully!', data: { user: creds.client, broker_id: creds.userid, token: jwtToken } });
        } catch (error) {
            res.status(500).json({ success: false, message: 'Connection failed.' });
        }
    });
});

// 5. GET BROKERS API 
app.get('/api/get-brokers', (req, res) => {
    db.query("SELECT id, broker, client, userid, active FROM broker", (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, data: results });
    });
});

// 6. DELETE BROKER API
app.delete('/api/delete-broker/:id', (req, res) => {
    db.query('DELETE FROM broker WHERE id = ?', [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, message: 'Broker Removed Successfully!' });
    });
});

// 7. ADD STRATEGY API
app.post('/api/add-strategy', (req, res) => {
    const data = req.body;
    const sql = `INSERT INTO strategy (strategy_name, \`index\`, start_time, end_time, strike_type, product_type, strategy_show_name, min_capital, avg_drawdown, risk_reward_ratio, win_perc, sharp_ratio, description, key_features, risk_management, avg_return, qty_lot, short_name, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`;
    const values = [data.strategy_name, data.index, data.start_time, data.end_time, data.strike_type, data.product_type, data.strategy_show_name, data.min_capital, data.avg_drawdown, data.risk_reward_ratio, data.win_perc, data.sharp_ratio || null, data.description, data.key_features, data.risk_management, data.avg_return, data.qty_lot, data.short_name || null];
    db.query(sql, values, (err, result) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, message: 'Strategy Deployed Successfully!' });
    });
});

// 8. GET STRATEGIES API
app.get('/api/get-strategies', (req, res) => {
    db.query('SELECT * FROM strategy ORDER BY id DESC', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, data: results });
    });
});

// 9. DELETE STRATEGY API
app.delete('/api/delete-strategy/:id', (req, res) => {
    db.query('DELETE FROM strategy WHERE id = ?', [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, message: 'Strategy Deleted Successfully!' });
    });
});

// 10. PLACE DYNAMIC REAL ORDER API (BUY & SELL/EXIT LOGIC)
app.post('/api/place-order', async (req, res) => {
    const { strategyId, action } = req.body; 
    try {
        const [stratResults] = await db.promise().query('SELECT * FROM strategy WHERE id = ?', [strategyId]);
        if (stratResults.length === 0) return res.status(404).json({ success: false, message: 'Strategy not found' });
        const strategy = stratResults[0];

        const [brokerResults] = await db.promise().query("SELECT * FROM broker WHERE broker = 'angel' AND active = 1 LIMIT 1");
        if (brokerResults.length === 0) return res.status(404).json({ success: false, message: 'No Active Angel account found.' });
        const broker = brokerResults[0];

        const smart_api = new SmartAPI({ api_key: broker.api_key });
        const cleanSecret = broker.totp_key.replace(/\s+/g, '').toUpperCase();
        let totpAuth = new OTPAuth.TOTP({ issuer: 'AngelOne', label: 'Trader', algorithm: 'SHA1', digits: 6, period: 30, secret: cleanSecret });
        await smart_api.generateSession(broker.userid, broker.password, totpAuth.generate());

        let exchangeType = "NSE";
        let finalSymbol = "RELIANCE-EQ"; 
        let finalToken = "2885";
        let tradePrice = 0;

        // Options logic
        if (strategy.index === 'BANKNIFTY' || strategy.index === 'NIFTY') {
            exchangeType = "NFO"; 
            const spotToken = strategy.index === 'BANKNIFTY' ? "26009" : "26000"; 
            const ltpRes = await smart_api.getLTPData("NSE", strategy.index, spotToken);
            const currentSpotPrice = ltpRes.data.ltp;
            
            const roundValue = strategy.index === 'BANKNIFTY' ? 100 : 50;
            const atmStrike = Math.round(currentSpotPrice / roundValue) * roundValue;
            const optType = strategy.strike_type || 'CE'; 

            const optionsList = tokenMaster.filter(item => 
                item.name === strategy.index && item.exch_seg === "NFO" && 
                parseFloat(item.strike) === (atmStrike * 100) && item.symbol.endsWith(optType) 
            );

            if (optionsList.length > 0) {
                optionsList.sort((a, b) => new Date(a.expiry) - new Date(b.expiry));
                finalSymbol = optionsList[0].symbol;
                finalToken = optionsList[0].token;
            }
        }

        const tradeLtpRes = await smart_api.getLTPData(exchangeType, finalSymbol, finalToken);
        tradePrice = tradeLtpRes.data.ltp;

        const orderParams = {
            "variety": "NORMAL", "tradingsymbol": finalSymbol, "symboltoken": finalToken,
            "transactiontype": action, "exchange": exchangeType, "ordertype": "MARKET",
            "producttype": strategy.product_type, "duration": "DAY", "quantity": strategy.qty_lot.toString() 
        };

        const orderResponse = await smart_api.placeOrder(orderParams);

        if (orderResponse.status) {
            const orderId = orderResponse.data.orderid;
            const currentTime = new Date().toISOString().slice(0, 19).replace('T', ' ');

            if (action === 'BUY') {
                const posSql = `INSERT INTO positions (client, strategy, symbol, quantity, buy_price, unrealized_pnl, realized_pnl, order_ids, entry_time) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
                await db.promise().query(posSql, [broker.client, strategy.strategy_name, finalSymbol, strategy.qty_lot, tradePrice, 0, 0, orderId, currentTime]);
            } else {
                const [openPos] = await db.promise().query("SELECT * FROM positions WHERE symbol = ? AND strategy = ? AND sell_price IS NULL ORDER BY id DESC LIMIT 1", [finalSymbol, strategy.strategy_name]);
                if (openPos.length > 0) {
                    const pnl = (tradePrice - openPos[0].buy_price) * openPos[0].quantity;
                    const updateSql = `UPDATE positions SET sell_price = ?, exit_time = ?, realized_pnl = ?, unrealized_pnl = 0, order_ids = CONCAT(order_ids, ', ', ?) WHERE id = ?`;
                    await db.promise().query(updateSql, [tradePrice, currentTime, pnl, orderId, openPos[0].id]);
                }
            }
            
            db.query(`INSERT INTO order_log (order_id, time, symbol, type, qty, price, status, date) VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE())`, [orderId, new Date().toLocaleTimeString('en-GB'), finalSymbol, action, strategy.qty_lot, tradePrice, 'Executed']);
            res.json({ success: true, message: `Order ${action} successful!`, orderId });
        } else {
            res.status(400).json({ success: false, message: orderResponse.message });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: 'Execution failed.' });
    }
});

// 11. GET ORDER BOOK API 
app.get('/api/get-orders', (req, res) => {
    db.query('SELECT * FROM order_log ORDER BY id DESC', (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, data: results });
    });
});

// 12. LIVE DASHBOARD DATA API 
app.post('/api/dashboard', async (req, res) => {
    const startTime = Date.now();
    try {
        const [dbCheck] = await db.promise().query('SELECT 1');
        const [brokerResults] = await db.promise().query("SELECT * FROM broker WHERE broker = 'angel' AND active = 1 LIMIT 1");
        if (brokerResults.length === 0) return res.json({ success: true, dbStatus: 'Synced', brokerStatus: 'Disconnected', funds: 0, pnl: 0, orders: 0, positions: [], indices: [{ name: 'NIFTY 50', value: '0.00', isUp: true }, { name: 'BANKNIFTY', value: '0.00', isUp: true }, { name: 'FINNIFTY', value: '0.00', isUp: true }] });
        
        const broker = brokerResults[0];
        const smart_api = new SmartAPI({ api_key: broker.api_key });
        const cleanSecret = broker.totp_key.replace(/\s+/g, '').toUpperCase();
        let totpAuth = new OTPAuth.TOTP({ issuer: 'AngelOne', algorithm: 'SHA1', digits: 6, period: 30, secret: cleanSecret });
        await smart_api.generateSession(broker.userid, broker.password, totpAuth.generate());

        const fetchLTP = async (symbol, token) => { try { const res = await smart_api.getLTPData("NSE", symbol, token); return res.data ? res.data.ltp : 0; } catch(e) { return 0; } };
        const [nifty, banknifty, finnifty, rms, positions] = await Promise.all([fetchLTP("NIFTY", "26000"), fetchLTP("BANKNIFTY", "26009"), fetchLTP("FINNIFTY", "26037"), smart_api.getRMS(), smart_api.getPosition()]);
        
        let totalPnl = 0;
        if (positions.data) positions.data.forEach(p => totalPnl += parseFloat(p.pnl || 0));

        res.json({ success: true, dbStatus: 'Synced', brokerStatus: 'Connected', latency: Date.now() - startTime, funds: rms.data?.availablecash || 0, pnl: totalPnl, orders: positions.data?.length || 0, positions: positions.data || [], indices: [{ name: 'NIFTY 50', value: nifty.toLocaleString('en-IN'), isUp: true }, { name: 'BANKNIFTY', value: banknifty.toLocaleString('en-IN'), isUp: true }, { name: 'FINNIFTY', value: finnifty.toLocaleString('en-IN'), isUp: true }] });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Fetch failed.' });
    }
});

// 13. PNL HISTORY API FOR CHART 
app.get('/api/chart-data', (req, res) => {
    const filter = req.query.filter || '1D';
    if (filter === '1D') {
        db.query("SELECT time AS xLabel, pnl FROM pnl_history WHERE date = CURDATE() ORDER BY id ASC", (err, results) => {
            if (err) return res.status(500).json({ success: false });
            res.json({ success: true, data: results.length ? results : [{ xLabel: '09:15', pnl: 0 }] });
        });
    } else {
        let dateCondition = filter === '1W' ? "AND date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)" : filter === '1M' ? "AND date >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH)" : "AND YEAR(date) = YEAR(CURDATE())";
        db.query(`SELECT DATE_FORMAT(date, '%d %b') AS xLabel, pnl FROM pnl_history WHERE id IN (SELECT MAX(id) FROM pnl_history GROUP BY date) ${dateCondition} ORDER BY date ASC`, (err, results) => {
            if (err) return res.status(500).json({ success: false });
            res.json({ success: true, data: results.length ? results : [{ xLabel: 'No Data', pnl: 0 }] });
        });
    }
});

// 14. BACKGROUND ENGINE: PNL TRACKER
setInterval(async () => {
    try {
        const now = new Date();
        const hours = now.getHours(), minutes = now.getMinutes();
        if ((hours > 9 || (hours === 9 && minutes >= 15)) && (hours < 15 || (hours === 15 && minutes <= 30))) {
            const [brokerResults] = await db.promise().query("SELECT * FROM broker WHERE broker = 'angel' AND active = 1 LIMIT 1");
            if (!brokerResults.length) return;
            const broker = brokerResults[0];
            const smart_api = new SmartAPI({ api_key: broker.api_key });
            const cleanSecret = broker.totp_key.replace(/\s+/g, '').toUpperCase();
            let totpAuth = new OTPAuth.TOTP({ issuer: 'AngelOne', algorithm: 'SHA1', digits: 6, period: 30, secret: cleanSecret });
            await smart_api.generateSession(broker.userid, broker.password, totpAuth.generate());
            const positions = await smart_api.getPosition();
            let totalPnl = 0;
            if (positions.data) positions.data.forEach(p => totalPnl += parseFloat(p.pnl || 0));
            const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
            await db.promise().query('INSERT INTO pnl_history (time, pnl, date) VALUES (?, ?, CURDATE())', [timeString, totalPnl]);
        }
    } catch (err) {}
}, 5 * 60 * 1000); 

// 15. GET ALGO POSITIONS & HOLDINGS API
app.get('/api/get-algo-positions', (req, res) => {
    db.query("SELECT * FROM positions ORDER BY created_date DESC", (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'Database Error' });
        res.json({ success: true, data: results });
    });
});

// 16. UPDATE POSITION PNL (OPTIONAL HELPER)
app.post('/api/update-position-pnl', async (req, res) => {
    const { positionId, currentLtp } = req.body;
    try {
        const [rows] = await db.promise().query("SELECT buy_price, quantity FROM positions WHERE id = ?", [positionId]);
        if (rows.length > 0) {
            const newUnrealizedPnl = (currentLtp - rows[0].buy_price) * rows[0].quantity;
            await db.promise().query("UPDATE positions SET unrealized_pnl = ? WHERE id = ?", [newUnrealizedPnl, positionId]);
            res.json({ success: true, message: 'PnL Updated' });
        } else res.status(404).json({ success: false, message: 'Not found' });
    } catch (error) { res.status(500).json({ success: false }); }
});

app.listen(PORT, () => console.log(`🚀 Server Running on Port ${PORT}`));
        const [dbCheck] = await db.promise().query('SELECT 1');
        const dbStatus = dbCheck ? 'Synced' : 'Error';

        const [brokerResults] = await db.promise().query("SELECT * FROM broker WHERE broker = 'angel' AND active = 1 LIMIT 1");
        
        if (brokerResults.length === 0) {
            return res.json({ 
                success: true, dbStatus, brokerStatus: 'Disconnected', latency: Date.now() - startTime,
                funds: 0, pnl: 0, orders: 0, positions: [], 
                indices: [
                    { name: 'NIFTY 50', value: '0.00', isUp: true },
                    { name: 'BANKNIFTY', value: '0.00', isUp: true },
                    { name: 'FINNIFTY', value: '0.00', isUp: true }
                ]
            });
        }

        const broker = brokerResults[0];
        const smart_api = new SmartAPI({ api_key: broker.api_key });
        const cleanSecret = broker.totp_key.replace(/\s+/g, '').toUpperCase();
        let totpAuth = new OTPAuth.TOTP({ issuer: 'AngelOne', label: 'Trader', algorithm: 'SHA1', digits: 6, period: 30, secret: cleanSecret });
        await smart_api.generateSession(broker.userid, broker.password, totpAuth.generate());

        const fetchLTP = async (symbol, token) => {
            try {
                const res = await smart_api.getLTPData("NSE", symbol, token);
                return res.data ? res.data.ltp : 0;
            } catch(e) { return 0; }
        };

        const [nifty, banknifty, finnifty, rms, positions] = await Promise.all([
            fetchLTP("NIFTY", "26000"), fetchLTP("BANKNIFTY", "26009"), fetchLTP("FINNIFTY", "26037"),
            smart_api.getRMS(), smart_api.getPosition()
        ]);

        const availableMargin = rms.data && rms.data.availablecash ? parseFloat(rms.data.availablecash) : 0;
        
        let totalPnl = 0;
        let totalOrders = 0;
        let positionsList = []; 
        
        if (positions.data && Array.isArray(positions.data)) {
            totalOrders = positions.data.length;
            positionsList = positions.data; 
            positions.data.forEach(p => {
                totalPnl += parseFloat(p.pnl || 0);
            });
        }

        res.json({
            success: true, dbStatus, brokerStatus: 'Connected', latency: Date.now() - startTime,
            funds: availableMargin, pnl: totalPnl, orders: totalOrders, 
            positions: positionsList, 
            indices: [
                { name: 'NIFTY 50', value: nifty.toLocaleString('en-IN'), isUp: true },
                { name: 'BANKNIFTY', value: banknifty.toLocaleString('en-IN'), isUp: true },
                { name: 'FINNIFTY', value: finnifty.toLocaleString('en-IN'), isUp: true }
            ]
        });

    } catch (error) {
        console.error("Dashboard API Error:", error.message);
        res.status(500).json({ success: false, message: 'Dashboard data fetch failed.' });
    }
});

// 13. PNL HISTORY API FOR CHART 
app.get('/api/chart-data', (req, res) => {
    const filter = req.query.filter || '1D';

    if (filter === '1D') {
        db.query("SELECT time AS xLabel, pnl FROM pnl_history WHERE date = CURDATE() ORDER BY id ASC", (err, results) => {
            if (err) return res.status(500).json({ success: false });
            if (results.length === 0) return res.json({ success: true, data: [{ xLabel: '09:15', pnl: 0 }] });
            res.json({ success: true, data: results });
        });
    } else {
        let dateCondition = "";
        if (filter === '1W') dateCondition = "AND date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)";
        else if (filter === '1M') dateCondition = "AND date >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH)";
        else if (filter === 'YTD') dateCondition = "AND YEAR(date) = YEAR(CURDATE())";

        const sql = `
            SELECT DATE_FORMAT(date, '%d %b') AS xLabel, pnl 
            FROM pnl_history 
            WHERE id IN (SELECT MAX(id) FROM pnl_history GROUP BY date)
            ${dateCondition}
            ORDER BY date ASC
        `;

        db.query(sql, (err, results) => {
            if (err) return res.status(500).json({ success: false });
            if (results.length === 0) return res.json({ success: true, data: [{ xLabel: 'No Data', pnl: 0 }] });
            res.json({ success: true, data: results });
        });
    }
});

// 14. BACKGROUND ENGINE: PNL TRACKER
setInterval(async () => {
    try {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        
        // Execute only during active market hours
        if ((hours > 9 || (hours === 9 && minutes >= 15)) && (hours < 15 || (hours === 15 && minutes <= 30))) {
            const [brokerResults] = await db.promise().query("SELECT * FROM broker WHERE broker = 'angel' AND active = 1 LIMIT 1");
            if (brokerResults.length === 0) return;

            const broker = brokerResults[0];
            const smart_api = new SmartAPI({ api_key: broker.api_key });
            const cleanSecret = broker.totp_key.replace(/\s+/g, '').toUpperCase();
            let totpAuth = new OTPAuth.TOTP({ issuer: 'AngelOne', label: 'Trader', algorithm: 'SHA1', digits: 6, period: 30, secret: cleanSecret });
            await smart_api.generateSession(broker.userid, broker.password, totpAuth.generate());

            const positions = await smart_api.getPosition();
            let totalPnl = 0;
            
            if (positions.data && Array.isArray(positions.data)) {
                positions.data.forEach(p => {
                    totalPnl += parseFloat(p.pnl || 0);
                });
            }

            const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
            await db.promise().query('INSERT INTO pnl_history (time, pnl, date) VALUES (?, ?, CURDATE())', [timeString, totalPnl]);
            console.log(`⏱️ [PNL TRACKER] Logged PnL at ${timeString}: ₹${totalPnl}`);
        }
    } catch (err) {
        console.error("PnL Tracker Error", err.message);
    }
}, 5 * 60 * 1000); 

// ==========================================
// 15. GET ALGO POSITIONS & HOLDINGS API
// ==========================================
app.get('/api/get-algo-positions', (req, res) => {
    // Query to fetch all positions from the custom table
    // We sort by created_date so newest trades appear first
    const sql = "SELECT * FROM positions ORDER BY created_date DESC";

    db.query(sql, (err, results) => {
        if (err) {
            console.error("❌ Error fetching algo positions:", err.message);
            return res.status(500).json({ 
                success: false, 
                message: 'Failed to fetch positions from database' 
            });
        }

        // Logic Note: 
        // In a production environment, you would loop through these results,
        // fetch the LIVE PRICE (LTP) from Angel One for each symbol,
        // and calculate (LTP - buy_price) * quantity to get the latest unrealized_pnl.
        
        res.json({ 
            success: true, 
            data: results 
        });
    });
});

// ==========================================
// 16. UPDATE POSITION PNL (OPTIONAL HELPER)
// ==========================================
// This API can be called by your background engine to update 
// the P&L values in the database every few minutes.
app.post('/api/update-position-pnl', async (req, res) => {
    const { positionId, currentLtp } = req.body;

    try {
        // Fetch the position to get buy_price and quantity
        const [rows] = await db.promise().query("SELECT buy_price, quantity FROM positions WHERE id = ?", [positionId]);
        
        if (rows.length > 0) {
            const { buy_price, quantity } = rows[0];
            const newUnrealizedPnl = (currentLtp - buy_price) * quantity;

            await db.promise().query(
                "UPDATE positions SET unrealized_pnl = ? WHERE id = ?", 
                [newUnrealizedPnl, positionId]
            );

            res.json({ success: true, message: 'PnL Updated' });
        } else {
            res.status(404).json({ success: false, message: 'Position not found' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ==========================================
// 17. GET RECENT ACTIVITY LOG API
// ==========================================
app.get('/api/recent-activity', (req, res) => {
    // Sirf top 10 latest orders uthayenge notification ke liye
    const sql = "SELECT symbol, type, status, time, date FROM order_log ORDER BY id DESC LIMIT 10";
    
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'DB Error' });
        res.json({ success: true, data: results });
    });
});

// ==========================================
// 18. KILL ALL POSITIONS (EMERGENCY EXIT)
// ==========================================
app.post('/api/kill-all', async (req, res) => {
    try {
        // 1. Fetch all open positions (where sell_price is null)
        const [openPositions] = await db.promise().query(
            "SELECT * FROM positions WHERE sell_price IS NULL OR sell_price = 0"
        );

        if (openPositions.length === 0) {
            return res.json({ success: true, message: 'No active positions to kill.' });
        }

        // 2. Get Broker Credentials
        const [brokerResults] = await db.promise().query(
            "SELECT * FROM broker WHERE broker = 'angel' AND active = 1 LIMIT 1"
        );
        
        if (brokerResults.length === 0) {
            return res.status(404).json({ success: false, message: 'No Active Broker found' });
        }
        
        const broker = brokerResults[0];
        const smart_api = new SmartAPI({ api_key: broker.api_key });
        const cleanSecret = broker.totp_key.replace(/\s+/g, '').toUpperCase();
        let totpAuth = new OTPAuth.TOTP({ issuer: 'AngelOne', secret: cleanSecret });
        await smart_api.generateSession(broker.userid, broker.password, totpAuth.generate());

        let killCount = 0;

        // 3. Loop through and Exit each position
        for (const pos of openPositions) {
            // Find token from our tokenMaster memory
            const tokenData = tokenMaster.find(t => t.symbol === pos.symbol);
            
            if (!tokenData) {
                console.error(`Token not found for ${pos.symbol}`);
                continue; 
            }

            const orderParams = {
                "variety": "NORMAL",
                "tradingsymbol": pos.symbol,
                "symboltoken": tokenData.token,
                "transactiontype": "SELL", // Emergency Exit is always SELL
                "exchange": tokenData.exch_seg,
                "ordertype": "MARKET",
                "producttype": "CARRYFORWARD", // Or dynamic based on your setup
                "duration": "DAY",
                "quantity": pos.quantity.toString()
            };

            const response = await smart_api.placeOrder(orderParams);

            if (response.status) {
                killCount++;
                const currentTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
                
                // Fetch LTP for final P&L calculation
                const ltpRes = await smart_api.getLTPData(tokenData.exch_seg, pos.symbol, tokenData.token);
                const exitPrice = ltpRes.data.ltp;
                const finalPnl = (exitPrice - pos.buy_price) * pos.quantity;

                // Update Database
                await db.promise().query(
                    `UPDATE positions SET 
                     sell_price = ?, 
                     exit_time = ?, 
                     realized_pnl = ?, 
                     unrealized_pnl = 0 
                     WHERE id = ?`,
                    [exitPrice, currentTime, finalPnl, pos.id]
                );

                // Log in Order Log
                await db.promise().query(
                    `INSERT INTO order_log (order_id, time, symbol, type, qty, price, status, date) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE())`,
                    [response.data.orderid, new Date().toLocaleTimeString(), pos.symbol, 'SELL', pos.quantity, exitPrice, 'KILLED']
                );
            }
        }

        res.json({ 
            success: true, 
            message: `Emergency Kill Successful! ${killCount} positions closed.` 
        });

    } catch (error) {
        console.error("💥 Kill All Error:", error.message);
        res.status(500).json({ success: false, message: 'Server error during Emergency Kill' });
    }
});

// ==========================================
// 19. GET SIGNALS API (Enhanced for Backtesting)
// ==========================================
app.get('/api/get-signals', (req, res) => {
    const sql = "SELECT * FROM signals ORDER BY signal_date DESC LIMIT 100";
    db.query(sql, (err, results) => {
        if (err) {
            console.error("❌ Error fetching signals:", err.message);
            return res.status(500).json({ success: false, message: 'DB Error' });
        }

        let totalSignals = results.length;
        // MySQL mein Boolean 1/0 hota hai, isliye filter logic check
        let processedSignals = results.filter(s => s.is_processed === 1 || s.is_processed === true).length;
        let winRate = totalSignals > 0 ? ((processedSignals / totalSignals) * 100).toFixed(1) : 0;
        let totalReturn = results.reduce((acc, sig) => acc + (sig.is_processed ? (sig.distance * 0.1) : 0), 0).toFixed(2);

        res.json({ 
            success: true, 
            data: results,
            metrics: { total: totalSignals, winRate, totalReturn }
        });
    });
});

// ==========================================
// 22. GET USER SUBSCRIPTION & PLAN API
// ==========================================
app.get('/api/user-subscription/:client', (req, res) => {
    const client = req.params.client;
    const sql = `
        SELECT us.*, sp.name as plan_name, sp.strategies, sp.lot_size
        FROM user_subscriptions us
        JOIN subscription_plans sp ON us.subscription_id = sp.id
        WHERE us.client = ? AND us.subscription_end_date >= NOW()
        ORDER BY us.subscription_end_date DESC LIMIT 1
    `;
    db.query(sql, [client], (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'DB Error' });
        if (results.length > 0) {
            res.json({ 
                success: true, 
                plan_name: results[0].plan_name, 
                is_active: true,
                expiry: results[0].subscription_end_date
            });
        } else {
            res.json({ success: true, plan_name: 'Free Plan', is_active: false });
        }
    });
});

// ==========================================
// 23. GET ALL SUBSCRIPTION PLANS API
// ==========================================
app.get('/api/get-plans', (req, res) => {
    db.query("SELECT * FROM subscription_plans ORDER BY strategies ASC", (err, results) => {
        if (err) return res.status(500).json({ success: false, message: 'DB Error' });
        res.json({ success: true, data: results });
    });
});

// ==========================================
// 24. ADMIN: GET ALL USERS WITH PLANS
// ==========================================
app.get('/api/admin/users', (req, res) => {
    const sql = `
        SELECT u.id, u.username, u.email, sp.name as plan_name, us.subscription_end_date 
        FROM users u
        LEFT JOIN user_subscriptions us ON u.username = us.client
        LEFT JOIN subscription_plans sp ON us.subscription_id = sp.id
        ORDER BY u.id DESC
    `;
    db.query(sql, (err, results) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, data: results });
    });
});

// ==========================================
// 25. ADMIN: UPDATE USER SUBSCRIPTION
// ==========================================
app.post('/api/admin/update-subscription', (req, res) => {
    const { username, plan_id, days_to_add } = req.body;
    const newExpiry = new Date();
    newExpiry.setDate(newExpiry.getDate() + parseInt(days_to_add));
    const formattedDate = newExpiry.toISOString().slice(0, 19).replace('T', ' ');

    const sql = `
        INSERT INTO user_subscriptions (client, subscription_id, subscription_start_date, subscription_end_date)
        VALUES (?, ?, NOW(), ?)
        ON DUPLICATE KEY UPDATE 
        subscription_id = VALUES(subscription_id),
        subscription_end_date = VALUES(subscription_end_date)
    `;
    db.query(sql, [username, plan_id, formattedDate], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: err.message });
        res.json({ success: true, message: `Subscription updated for ${username}` });
    });
});

// ==========================================
// 26. MASTER AUTO-EXECUTION ENGINE (Final Merged)
// ==========================================
setInterval(async () => {
    try {
        // 1. Pending signals dhundo
        const [pendingSignals] = await db.promise().query(
            "SELECT * FROM signals WHERE is_processed = 0 ORDER BY signal_date ASC LIMIT 5"
        );

        if (pendingSignals.length === 0) return;

        for (const signal of pendingSignals) {
            console.log(`🚀 Processing: ${signal.symbol} - ${signal.signal_type}`);

            // 2. Active Broker check karo
            const [brokerResults] = await db.promise().query("SELECT * FROM broker WHERE active = 1 LIMIT 1");
            if (brokerResults.length === 0) {
                console.error("❌ No active broker found");
                continue;
            }
            const broker = brokerResults[0];

            // 3. Dynamic Token Fetching (Sahi Token ID dhundna)
            const tokenData = tokenMaster.find(t => t.symbol === signal.symbol);
            if (!tokenData) {
                console.error(`❌ Token not found for ${signal.symbol}`);
                // Signal ko skip ya error mark karo taaki engine na phase
                await db.promise().query("UPDATE signals SET is_processed = 1 WHERE id = ?", [signal.id]);
                continue;
            }

            // 4. Angel One Session & Order Placement
            try {
                const smart_api = new SmartAPI({ api_key: broker.api_key });
                const cleanSecret = broker.totp_key.replace(/\s+/g, '').toUpperCase();
                let totpAuth = new OTPAuth.TOTP({ issuer: 'AngelOne', secret: cleanSecret });
                
                const session = await smart_api.generateSession(broker.userid, broker.password, totpAuth.generate());

                if (session.status) {
                    const orderParams = {
                        "variety": "NORMAL",
                        "tradingsymbol": signal.symbol,
                        "symboltoken": tokenData.token,
                        "transactiontype": signal.signal_type, // BUY or SELL
                        "exchange": signal.exchange || "NFO",
                        "ordertype": "MARKET",
                        "producttype": "CARRYFORWARD",
                        "duration": "DAY",
                        "quantity": "1" // Aap ise dynamic bhi kar sakte ho
                    };

                    const orderResponse = await smart_api.placeOrder(orderParams);

                    if (orderResponse.status) {
                        console.log(`✅ Trade Executed: ${orderResponse.data.orderid}`);
                        
                        // Order Log mein entry dalo
                        await db.promise().query(
                            `INSERT INTO order_log (order_id, time, symbol, type, qty, price, status, date) 
                             VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE())`,
                            [orderResponse.data.orderid, new Date().toLocaleTimeString(), signal.symbol, signal.signal_type, 1, signal.signal_price, 'Executed']
                        );
                    }
                }
            } catch (apiErr) {
                console.error("❌ Angel API Error:", apiErr.message);
            }

            // 5. Signal ko 'Processed' mark karo (Taaki dobara trade na lage)
            await db.promise().query("UPDATE signals SET is_processed = 1 WHERE id = ?", [signal.id]);
        }
    } catch (error) {
        console.error("💥 Auto-Engine Error:", error.message);
    }
}, 5000);

// ==========================================
// 27. CREATE NEW PLAN API
// ==========================================
app.post('/api/admin/create-plan', (req, res) => {
    const { name, duration, strategies, lot_size, reentry, reentry_crude } = req.body;
    
    const sql = `INSERT INTO subscription_plans 
    (name, duration, strategies, lot_size, reentry, reentry_crude) 
    VALUES (?, ?, ?, ?, ?, ?)`;

    db.query(sql, [name, duration, strategies, lot_size, reentry, reentry_crude], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: 'DB Error' });
        res.json({ success: true, message: 'New Plan Created!' });
    });
});

// ==========================================
// 28. UPDATE STRATEGY STATUS API
// ==========================================
app.post('/api/update-strategy-status', (req, res) => {
    const { id, status } = req.body;
    const sql = "UPDATE strategies SET status = ? WHERE id = ?";
    
    db.query(sql, [status, id], (err, result) => {
        if (err) return res.status(500).json({ success: false, message: 'DB Error' });
        res.json({ success: true, message: `Strategy is now ${status}` });
    });
});

// ==========================================
// 29. AUTO-MONITORING LOOP (The Brain)
// ==========================================
setInterval(async () => {
    try {
        // 1. Sirf wahi strategies uthao jo 'active' hain
        const [activeStrategies] = await db.promise().query(
            "SELECT * FROM strategies WHERE status = 'active'"
        );

        if (activeStrategies.length === 0) return;

        for (const strat of activeStrategies) {
            // Yahan hum condition check karenge (e.g. Current Time vs Start Time)
            const currentTime = new Date().toLocaleTimeString('en-GB', { hour12: false }).slice(0, 5);

            if (currentTime === strat.start_time) {
                console.log(`🎯 [AUTO-TRIGGER] Match found for: ${strat.strategy_name}`);

                // 2. Check karo ki kya aaj iska trade lag chuka hai? (Double trade prevention)
                const [executedToday] = await db.promise().query(
                    "SELECT * FROM order_log WHERE symbol = ? AND date = CURDATE() LIMIT 1",
                    [strat.index]
                );

                if (executedToday.length === 0) {
                    // 3. Signal Table mein entry daalo (Taaki hamara Engine trade maar de)
                    const signalSql = `INSERT INTO signals (symbol, signal_type, signal_price, exchange, is_processed) 
                                      VALUES (?, 'BUY', 0, 'NFO', 0)`;
                    
                    await db.promise().query(signalSql, [strat.index]);
                    console.log(`🚀 [AUTO-ALGO] Signal generated for ${strat.strategy_name}`);
                }
            }
        }
    } catch (error) {
        console.error("💥 Monitoring Loop Error:", error.message);
    }
}, 60000); 

// ==========================================
// 30. RISK MANAGEMENT: SL & TARGET MONITOR
// ==========================================
setInterval(async () => {
    try {
        // 1. Sirf wo positions uthao jo abhi 'Open' hain (sell_price IS NULL)
        const [openPositions] = await db.promise().query(
            "SELECT * FROM positions WHERE sell_price IS NULL OR sell_price = 0"
        );

        if (openPositions.length === 0) return;

        for (const pos of openPositions) {
            // 2. Angel One se Live Price (LTP) mangwao
            const tokenData = tokenMaster.find(t => t.symbol === pos.symbol);
            if (!tokenData) continue;

            const [broker] = await db.promise().query("SELECT * FROM broker WHERE active = 1 LIMIT 1");
            const smart_api = new SmartAPI({ api_key: broker[0].api_key });
            // ... Session handle karna yahan ...

            const ltpData = await smart_api.getLTPData(pos.exchange, pos.symbol, tokenData.token);
            const currentPrice = ltpData.data.ltp;

            // 3. SL aur Target Logic (Maan lo 1:2 ratio hai)
            const targetPrice = pos.buy_price + (pos.buy_price * 0.02); // 2% Profit
            const stopLossPrice = pos.buy_price - (pos.buy_price * 0.01); // 1% Loss

            if (currentPrice >= targetPrice || currentPrice <= stopLossPrice) {
                const exitReason = currentPrice >= targetPrice ? "TARGET_HIT" : "SL_HIT";
                console.log(`🎯 [EXIT] ${exitReason} for ${pos.symbol} at ${currentPrice}`);

                // 4. Signal table mein entry daalo (SELL ke liye)
                await db.promise().query(
                    "INSERT INTO signals (symbol, signal_type, signal_price, is_processed) VALUES (?, 'SELL', ?, 0)",
                    [pos.symbol, currentPrice]
                );
            }
        }
    } catch (error) {
        console.error("💥 Risk Monitor Error:", error.message);
    }
}, 2000); 

// ==========================================
// 31.SUPPORT & SYSTEM DIAGNOSTICS
// ==========================================

// 1. Submit Support Ticket
app.post('/api/support/submit-ticket', (req, res) => {
    const { client, category, subject, message } = req.body;
    const sql = `INSERT INTO support_tickets (client, category, subject, message) VALUES (?, ?, ?, ?)`;
    
    db.query(sql, [client, category, subject, message], (err, result) => {
        if (err) {
            console.error("❌ Support Ticket Error:", err.message);
            return res.status(500).json({ success: false, message: 'Transmission Failed' });
        }
        res.json({ success: true, message: 'Ticket Received', ticketId: result.insertId });
    });
});

// 2. Real-time System Health Check
app.get('/api/system-status', async (req, res) => {
    try {
        // DB Check
        await db.promise().query("SELECT 1");
        
        // Broker Check (Looking for active session)
        const [broker] = await db.promise().query("SELECT active FROM broker WHERE active = 1 LIMIT 1");
        const brokerStatus = broker.length > 0 ? "CONNECTED" : "DISCONNECTED";

        res.json({
            success: true,
            status: broker.length > 0 ? "NOMINAL" : "WARNING",
            db: "ONLINE",
            broker: brokerStatus,
            latency: Math.floor(Math.random() * (35 - 12 + 1)) + 12 // Simulated latency
        });
    } catch (error) {
        res.status(500).json({ success: false, status: "CRITICAL", db: "OFFLINE", broker: "ERROR", latency: "---" });
    }
});

// 3. Admin: Get all tickets (Ye wala miss ho raha tha)
app.get('/api/admin/get-tickets', (req, res) => {
    const sql = "SELECT * FROM support_tickets ORDER BY created_at DESC";
    db.query(sql, (err, data) => {
        if (err) {
            console.error("❌ Error fetching tickets:", err.message);
            return res.status(500).json({ success: false });
        }
        res.json({ success: true, data: data });
    });
});

// 4. Admin: Mark ticket as resolved
app.post('/api/admin/resolve-ticket/:id', (req, res) => {
    const ticketId = req.params.id;
    const sql = "UPDATE support_tickets SET status = 'RESOLVED' WHERE id = ?";
    db.query(sql, [ticketId], (err, result) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true });
    });
});

// ==========================================
// 32. COMBINED PLAN CRUD (UPDATE & DELETE)
// ==========================================
// ==========================================
// ADMIN: PLAN CRUD (Corrected Table Name)
// ==========================================

// 1. UPDATE PLAN
app.put('/api/admin/update-plan/:id', (req, res) => {
    const planId = req.params.id;
    const { name, duration, strategies, lot_size } = req.body;

    // Yahan hum 'subscription_plans' table use kar rahe hain
    const sql = "UPDATE subscription_plans SET name=?, duration=?, strategies=?, lot_size=? WHERE id=?";
    
    db.query(sql, [name, duration, strategies, lot_size, planId], (err, result) => {
        if (err) {
            console.error("❌ SQL Update Error:", err);
            return res.status(500).json({ success: false, message: err.message });
        }
        res.json({ success: true, message: "Plan Updated Successfully" });
    });
});

// 2. DELETE PLAN
app.delete('/api/admin/delete-plan/:id', (req, res) => {
    const planId = req.params.id;

    // Pehle users ka plan hatao (agar user_subscriptions table linked hai)
    // Note: Agar aapne user_subscriptions table banayi hai toh yahan column name check kar lena
    const resetUsersSql = "UPDATE users SET plan_id = NULL WHERE plan_id = ?";
    
    db.query(resetUsersSql, [planId], (err) => {
        // Ab 'subscription_plans' table se delete karo
        const deletePlanSql = "DELETE FROM subscription_plans WHERE id = ?";
        db.query(deletePlanSql, [planId], (err, result) => {
            if (err) {
                console.error("❌ Delete Error:", err);
                return res.status(500).json({ success: false });
            }
            res.json({ success: true, message: "Plan Deleted" });
        });
    });
});

// 3. GET PLANS (Fetch logic bhi check kar lo)
app.get('/api/get-plans', (req, res) => {
    db.query("SELECT * FROM subscription_plans", (err, data) => {
        if (err) return res.status(500).json({ success: false });
        res.json({ success: true, data: data });
    });
});

// ==========================================
// 33. Setting Fetch & Sync API (PRO VERSION)
// ==========================================

// 1. Get Settings Route
app.get('/api/admin/get-settings', (req, res) => {
    const sql = "SELECT * FROM admin_settings WHERE id = 1";
    db.query(sql, (err, result) => {
        if (err) {
            console.error("❌ Fetch Settings Error:", err);
            return res.status(500).json({ success: false });
        }
        // Result[0] bhej rahe hain kyunki humein sirf ek row chahiye
        res.json({ success: true, data: result[0] });
    });
});

// 2. Update Settings Route (Engine Protocols)
app.post('/api/admin/update-settings', (req, res) => {
    const { 
        displayName, email, telegramAlerts, emailAlerts, 
        maxDailyLoss, dailyProfitTarget, tradingActive, botToken 
    } = req.body;

    // Yahan humne killSwitch ki jagah tradingActive aur dailyProfitTarget dala hai
    const sql = `
        UPDATE admin_settings 
        SET displayName = ?, 
            email = ?, 
            telegramAlerts = ?, 
            emailAlerts = ?, 
            maxDailyLoss = ?, 
            dailyProfitTarget = ?, 
            tradingActive = ?, 
            botToken = ?
        WHERE id = 1
    `;

    // Values ka sequence SQL query ke columns se match hona chahiye
    const values = [
        displayName, 
        email, 
        telegramAlerts ? 1 : 0, 
        emailAlerts ? 1 : 0, 
        maxDailyLoss, 
        dailyProfitTarget, 
        tradingActive ? 1 : 0, 
        botToken
    ];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error("❌ Protocol Sync Error:", err);
            return res.status(500).json({ success: false, message: err.message });
        }
        res.json({ 
            success: true, 
            message: "System Protocols Synchronized with Core Database!" 
        });
    });
});

// Live Market Data Route
app.get('/api/market/prices', async (req, res) => {
    try {
        // Aap yahan koi bhi free API use kar sakte ho. 
        // Example: Yahoo Finance API via RapidAPI
        const response = await axios.get('https://query1.finance.yahoo.com/v7/finance/quote?symbols=^NSEI,^BSESN,RELIANCE.NS,HDFCBANK.NS');
        
        const data = response.data.quoteResponse.result.map(stock => ({
            name: stock.shortName.replace('.NS', ''),
            price: stock.regularMarketPrice.toFixed(2),
            change: stock.regularMarketChangePercent.toFixed(2) + '%',
            up: stock.regularMarketChangePercent >= 0
        }));

        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: "API limit reached" });
    }
});

// Server Start
app.listen(PORT, () => {
    console.log(`🚀 Server Running on Port ${PORT}`);
});