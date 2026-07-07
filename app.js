const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ミドルウェアの設定
app.use(cors());
app.use(express.json()); // POST等で送られてくるJSONを解析できるようにする

// publicフォルダ内の静的ファイル（index.htmlなど）を配信する設定
app.use(express.static(path.join(__dirname, 'public')));

// PostgreSQLへの接続設定（環境に合わせて変更してください）
const pool = new Pool({
  user: 'postgres',           // あなたのPostgreSQLのユーザー名
  host: 'localhost',
  database: 'wishlist_db',    // あなたが作成したデータベース名
  password: 'Jun180722',       // あなたのPostgreSQLのパスワード
  port: 5432,
});

// データベース接続テスト
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('データベースの接続に失敗しました:', err.stack);
  } else {
    console.log('データベースに正常に接続されました');
  }
});

/**
 * 1. GET /api/wishes : 欲しいもの一覧を取得
 */
app.get('/api/wishes', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM wishes ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
});

/**
 * 2. POST /api/wishes : 新しい欲しいものを追加
 */
app.post('/api/wishes', async (req, res) => {
  try {
    const { item_name, price } = req.body;

    // バリデーション
    if (!item_name || price === undefined) {
      return res.status(400).json({ error: 'item_name と price は必須です' });
    }

    const query = 'INSERT INTO wishes (item_name, price) VALUES ($1, $2) RETURNING *';
    const values = [item_name, price];
    const result = await pool.query(query, values);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
});

/**
 * 3. DELETE /api/wishes/:id : 指定されたIDのデータを削除
 */
app.delete('/api/wishes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const query = 'DELETE FROM wishes WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: '該当するアイテムが見つかりませんでした' });
    }

    res.json({ message: '削除が成功しました', deleted: result.rows[0] });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'サーバーエラーが発生しました' });
  }
});

// サーバー起動
app.listen(PORT, () => {
  console.log(`サーバーが起動しました: http://localhost:${PORT}`);
});